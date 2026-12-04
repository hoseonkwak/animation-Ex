import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import process from 'node:process'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { parse } from 'parse5'
import { chromium } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { extractLegacyDependency, legacyRedirectUrl } from './legacy-preview.mjs'
import { extractEmbeddedFonts } from './snapshot-assets.mjs'
import {
  fullCatalog,
  manifestPath,
  runtimeReportPath as reportPath,
  rawDirectory as directory,
} from './self-hosted-paths.mjs'

const appRoot = path.resolve(import.meta.dirname, '..')
const root = path.resolve(appRoot, '../..')
const codepenHost = (host) =>
  /(^|\.)(codepen\.io|cdpn\.io|codepen\.dev|codepenusercontent\.com|pens\.io)$/.test(host)
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const blockedOrigins = new Map()
const sharedAssetCache = new Map()
const stylesheetCache = new Map()
let nextCompiledRequest = 0
async function publicCompiledDependency(url) {
  const source = new URL(url)
  const match = source.pathname.match(/^\/([\w-]+)\/pen\/([\w-]+)(?:\/[\w-]+)?\.(js|css)$/)
  if (source.origin !== 'https://codepen.io' || !match)
    throw new Error('UNSUPPORTED_PEN_DEPENDENCY')
  let target = `https://cdpn.io/${match[1]}/fullpage/${match[2]}?anon=true&view=`
  for (let hop = 0; hop < 6; hop++) {
    const slot = Math.max(Date.now(), nextCompiledRequest)
    nextCompiledRequest = slot + 550
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, slot - Date.now())))
    if (blockedOrigins.has('https://cdpn.io'))
      throw new Error(blockedOrigins.get('https://cdpn.io'))
    const response = await fetch(target, { redirect: 'manual', signal: AbortSignal.timeout(20000) })
    if ([403, 429].includes(response.status)) {
      blockedOrigins.set('https://cdpn.io', 'ACQUISITION_STOP_' + response.status)
      throw new Error('ACQUISITION_STOP_' + response.status)
    }
    if ([301, 302, 303, 307, 308].includes(response.status) && response.headers.get('location')) {
      target = legacyRedirectUrl(target, response.headers.get('location'))
      continue
    }
    if (!response.ok) throw new Error('DEPENDENCY_COMPILED_HTTP_' + response.status)
    const wrapper = await response.text()
    if (wrapper.length > 5000000) throw new Error('DEPENDENCY_TOO_LARGE')
    const compiled = extractLegacyDependency(
      wrapper,
      new URL(target).pathname.split('/').at(-1),
      '.' + match[3],
      target,
    )
    return {
      bytes: Buffer.from(compiled.code),
      sourceDocument: {
        url: target,
        sha256: digest(wrapper),
        bytes: Buffer.byteLength(wrapper),
        ...(compiled.aliasEvidence ? { aliasEvidence: compiled.aliasEvidence } : {}),
      },
      sourceCanonicalUrl: compiled.canonicalUrl,
      licenseCode: 'MIT',
    }
  }
  throw new Error('DEPENDENCY_REDIRECT_LIMIT')
}

function preserveAccessBlocks(items) {
  for (const item of items) {
    if (!/^ACQUISITION_STOP_(403|429)$/.test(item.failureCode ?? '')) continue
    const url = item.failedUrl ?? item.rawOrigin
    if (url) blockedOrigins.set(new URL(url).origin, item.failureCode)
  }
}

async function json(file, value) {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify(value, null, 2) + '\n')
}

async function request(url) {
  const origin = new URL(url).origin
  if (blockedOrigins.has(origin)) {
    const error = new Error(blockedOrigins.get(origin))
    error.url = String(url)
    throw error
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if ([403, 429].includes(response.status)) {
    blockedOrigins.set(origin, 'ACQUISITION_STOP_' + response.status)
    const error = new Error('ACQUISITION_STOP_' + response.status)
    error.url = String(url)
    error.mitigation = response.headers.get('cf-mitigated')
    throw error
  }
  if (!response.ok) {
    const error = new Error('HTTP_' + response.status + ': ' + url)
    error.status = response.status
    throw error
  }
  return response
}

function links(text, url, type) {
  const found = new Set()
  const add = (raw) => {
    if (!raw || /^(#|data:|blob:|mailto:|javascript:)/i.test(raw)) return
    try {
      const resolved = new URL(raw, url)
      if (['http:', 'https:'].includes(resolved.protocol)) found.add(resolved.href)
    } catch {
      /* 불완전한 동적 URL은 실행 검증에서 확인한다. */
    }
  }
  if (type.includes('html')) {
    const visit = (node) => {
      for (const attribute of node.attrs ?? []) {
        if (
          ['src', 'poster'].includes(attribute.name) ||
          (attribute.name === 'href' && ['link', 'image', 'use'].includes(node.tagName))
        )
          add(attribute.value)
      }
      for (const child of node.childNodes ?? []) visit(child)
    }
    visit(parse(text))
  }
  for (const match of text.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/gi)) add(match[1])
  for (const match of text.matchAll(
    /(?:from\s*|import\s*\(|import\s+|new URL\(\s*|fetch\(\s*)["']([^"'\s]+)["']/g,
  )) {
    if (/^(\.|\/|https?:)/.test(match[1]) || type.includes('css')) add(match[1])
  }
  for (const match of text.matchAll(/https?:\/\/[^\s"'<>\\)]+/g)) add(match[0])
  return [...found]
}

function localFile(base, pathname) {
  const result = path.resolve(base, '.' + decodeURIComponent(pathname))
  if (!result.startsWith(path.resolve(base) + path.sep)) throw new Error('INVALID_FILE_PATH')
  return result
}

async function selectTargets() {
  if (fullCatalog) {
    const inventory = JSON.parse(
      await readFile(path.join(appRoot, '.wrangler/self-hosted-expansion/inventory.json'), 'utf8'),
    )
    if (!inventory.complete || inventory.items.length !== inventory.expectedTotal)
      throw new Error('INCOMPLETE_CATALOG_INVENTORY')
    return inventory.items
  }
  const base = 'https://kwak-motion-lab-production.kwak-motion-lab.workers.dev'
  const candidates = []
  let cursor
  for (let page = 0; page < 8 && candidates.length < 40; page++) {
    const url = new URL(base + '/api/v1/examples')
    url.searchParams.set('limit', '24')
    if (cursor) url.searchParams.set('cursor', cursor)
    const data = (await (await request(url)).json()).data
    for (const item of data.items) {
      const match = item.preview.embedUrl.match(/\/embed\/([0-9a-f-]{36})\?/)
      if (match && !candidates.some((old) => old.slug === item.slug)) {
        candidates.push({ ...item, rawOrigin: 'https://' + match[1] + '.codepenusercontent.com' })
      }
    }
    cursor = data.nextCursor
    if (!cursor) break
  }
  const groups = new Map()
  for (const item of candidates) {
    const group = item.tags.section?.[0] ?? 'unclassified'
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(item)
  }
  const selected = []
  while (selected.length < 60 && [...groups.values()].some((items) => items.length)) {
    for (const items of groups.values()) {
      if (items.length && selected.length < 60) selected.push(items.shift())
    }
  }
  if (selected.length < 24) throw new Error('INSUFFICIENT_RAW_FILE_TARGETS')
  for (const item of selected) {
    item.source = (await (await request(base + '/api/v1/examples/' + item.slug)).json()).data.source
  }
  return selected
}

async function acquire() {
  const items = await selectTargets()
  let previous = []
  try {
    previous = JSON.parse(await readFile(manifestPath, 'utf8')).items
  } catch {
    /* 첫 실행 */
  }
  if (fullCatalog && previous.length === 0) {
    previous = JSON.parse(
      await readFile(
        path.join(root, 'docs/evidence/SELF_HOSTED_RAW_PILOT_2026-11-18.json'),
        'utf8',
      ),
    ).items
  }
  preserveAccessBlocks(previous)
  const manifest = {
    schemaVersion: 1,
    selectedAt: new Date().toISOString(),
    acquisitionMethod: 'official-public-raw-file-urls',
    documentationUrl: 'https://blog.codepen.io/docs/live-view/raw-file-urls/',
    items: [],
  }
  const batchLimit = fullCatalog ? Number(process.env.SELF_HOSTED_BATCH_SIZE ?? 25) : Infinity
  if (fullCatalog && (!Number.isInteger(batchLimit) || batchLimit < 1 || batchLimit > 50))
    throw new Error('INVALID_BATCH_SIZE')
  let attempted = 0
  for (const item of items) {
    const existing = previous.find((record) => record.slug === item.slug)
    const importMapFix =
      existing?.status === 'failed' &&
      existing.failureCode?.startsWith('HTTP_404:') &&
      existing.failureCode.includes('/three/')
    const missingFileRepair =
      fullCatalog &&
      existing?.failureCode?.startsWith('HTTP_404:') &&
      !existing.failureCode.includes('.codepen.dev/') &&
      !existing.failureCode.endsWith('/index.html')
    if (existing && existing.status !== 'pending' && !importMapFix && !missingFileRepair) {
      manifest.items.push(existing)
      if (!fullCatalog) console.log('preserved', existing.slug, existing.status)
      continue
    }
    const record = {
      slug: item.slug,
      title: item.title,
      sections: item.tags.section ?? [],
      technologies: item.tags.technology ?? [],
      source: item.source,
      rawOrigin: item.rawOrigin,
      status: 'pending',
      files: [],
      externalOrigins: [],
    }
    manifest.items.push(record)
    if (!item.rawOrigin) {
      record.status = 'blocked'
      record.failureCode = item.resolutionFailure ?? 'LEGACY_RAW_ORIGIN_UNRESOLVED'
      continue
    }
    if (attempted >= batchLimit) continue
    attempted++
    try {
      const queue = [item.rawOrigin + '/index.html']
      const visited = new Set()
      const origins = new Set()
      let totalBytes = 0
      while (queue.length) {
        const url = queue.shift()
        const parsed = new URL(url)
        const key = parsed.pathname
        if (visited.has(key)) continue
        visited.add(key)
        if (visited.size > 80) throw new Error('FILE_LIMIT')
        const cached = existing?.files.find((file) => file.path === parsed.pathname)
        let response = null
        let acquiredFrom = url
        if (!cached) {
          try {
            response = await request(url)
          } catch (error) {
            if (
              !fullCatalog ||
              error.status !== 404 ||
              key === '/index.html' ||
              !/\.(css|m?js)$/.test(key)
            )
              throw error
            // Raw and built output can differ for platform-generated files.
            // Use the same Pen's public build only for a missing file, never for
            // an access denial, and never accept an HTML error page as code.
            const liveOrigin = item.rawOrigin.replace('.codepenusercontent.com', '.codepen.dev')
            acquiredFrom = liveOrigin + parsed.pathname + parsed.search
            response = await request(acquiredFrom)
            const type = response.headers.get('content-type') ?? ''
            if (
              key.endsWith('.css')
                ? !type.includes('text/css')
                : !/(javascript|ecmascript)/.test(type)
            )
              throw new Error('INVALID_BUILD_FILE_CONTENT_TYPE: ' + acquiredFrom, { cause: error })
          }
        }
        const bytes = cached
          ? await readFile(localFile(path.join(directory, item.slug, 'files'), parsed.pathname))
          : Buffer.from(await response.arrayBuffer())
        if (cached && digest(bytes) !== cached.sha256) throw new Error('CACHE_HASH_MISMATCH')
        totalBytes += bytes.length
        if (totalBytes > 20_000_000) throw new Error('BYTE_LIMIT')
        const contentType = cached?.contentType ?? response.headers.get('content-type') ?? ''
        const file = localFile(path.join(directory, item.slug, 'files'), parsed.pathname)
        await mkdir(path.dirname(file), { recursive: true })
        await writeFile(file, bytes)
        record.files.push({
          path: parsed.pathname,
          sourceUrl: url,
          acquiredFrom: cached?.acquiredFrom ?? acquiredFrom,
          contentType,
          bytes: bytes.length,
          sha256: digest(bytes),
        })
        const textual = /\.(html?|css|m?js|json|svg)$/i.test(parsed.pathname)
        if (textual) {
          for (const link of links(
            bytes.toString('utf8'),
            url,
            parsed.pathname.endsWith('.html')
              ? 'html'
              : parsed.pathname.endsWith('.css')
                ? 'text/css'
                : 'javascript',
          )) {
            const dependency = new URL(link)
            if (dependency.origin === item.rawOrigin) {
              if (
                /\.(?:html?|css|m?js|json|svg|png|jpe?g|webp|gif|avif|woff2?|ttf|mp3|mp4)$/i.test(
                  dependency.pathname,
                )
              )
                queue.push(link)
            } else origins.add(dependency.origin)
          }
        }
      }
      record.externalOrigins = [...origins].sort()
      record.status = 'acquired'
      record.totalBytes = totalBytes
      await json(path.join(directory, item.slug, 'source.json'), record)
      console.log('acquired', item.slug, record.files.length, totalBytes)
    } catch (error) {
      record.status = 'failed'
      record.failureCode = error.message
      if (error.url) record.failedUrl = error.url
      if (error.mitigation) record.mitigation = error.mitigation
      console.log('failed', item.slug, error.message)
    }
    await json(manifestPath, manifest)
  }
  await json(manifestPath, manifest)
  if (fullCatalog) {
    console.log(
      JSON.stringify({
        total: manifest.items.length,
        attempted,
        statuses: Object.fromEntries(
          ['acquired', 'failed', 'blocked', 'pending'].map((status) => [
            status,
            manifest.items.filter((item) => item.status === status).length,
          ]),
        ),
      }),
    )
  }
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}

async function enrichStyles(manifest, persist = true) {
  const blockedHosts = new Set()
  for (const item of manifest.items.filter((record) => record.status === 'acquired')) {
    const origins = new Set(item.externalOrigins)
    const stylesheets = new Set(item.stylesheets?.map((record) => record.url) ?? [])
    item.stylesheets ??= []
    const pending = []
    for (const file of [...item.files, ...(item.codepenAssets ?? [])].filter(
      (record) => record.path && /\.(html|css|m?js)$/.test(record.path),
    )) {
      const text = await readFile(
        localFile(path.join(directory, item.slug, 'files'), file.path),
        'utf8',
      )
      pending.push(
        ...links(
          text,
          file.sourceUrl,
          file.path.endsWith('.html')
            ? 'html'
            : file.path.endsWith('.css')
              ? 'text/css'
              : 'javascript',
        ),
      )
    }
    while (pending.length && stylesheets.size < 16) {
      const url = pending.shift()
      const parsed = new URL(url)
      if (
        parsed.origin === item.rawOrigin ||
        codepenHost(parsed.hostname) ||
        blockedHosts.has(parsed.hostname) ||
        stylesheets.has(url) ||
        !(
          /\.css$/.test(parsed.pathname) ||
          ['fonts.googleapis.com', 'fonts.bunny.net'].includes(parsed.hostname)
        )
      )
        continue
      stylesheets.add(url)
      origins.add(parsed.origin)
      try {
        let cached = stylesheetCache.get(url)
        if (!cached) {
          const response = await request(url)
          const text = await response.text()
          if (!response.headers.get('content-type')?.includes('text/css'))
            throw new Error('STYLESHEET_MIME_MISMATCH')
          if (Buffer.byteLength(text) > 5000000) throw new Error('STYLESHEET_TOO_LARGE')
          cached = {
            sha256: digest(text),
            dependencies: links(text, response.url, 'text/css'),
            text,
            resolutionUrl: response.url,
          }
          stylesheetCache.set(url, cached)
        }
        item.stylesheets.push({ url, sha256: cached.sha256 })
        if (
          extractEmbeddedFonts(cached.text).files.length ||
          cached.dependencies.some((value) =>
            ['assets.codepen.io', 's.cdpn.io'].includes(new URL(value).hostname),
          )
        ) {
          item.codepenAssets ??= []
          if (!item.codepenAssets.some((asset) => asset.sourceUrl === url && asset.path)) {
            const servedPath = '/__external_styles__/' + digest(url).slice(0, 24) + '.css'
            const target = localFile(path.join(directory, item.slug, 'files'), servedPath)
            await mkdir(path.dirname(target), { recursive: true })
            await writeFile(target, cached.text)
            item.codepenAssets.push({
              sourceUrl: url,
              path: servedPath,
              sha256: cached.sha256,
              bytes: Buffer.byteLength(cached.text),
              kind: 'external-stylesheet',
              resolutionUrl: cached.resolutionUrl,
            })
          }
        }
        for (const dependency of cached.dependencies) {
          origins.add(new URL(dependency).origin)
          pending.push(dependency)
        }
      } catch (error) {
        if (error.message.startsWith('ACQUISITION_STOP_')) blockedHosts.add(parsed.hostname)
        item.stylesheets.push({ url, failureCode: error.message })
      }
    }
    item.externalOrigins = [...origins].sort()
  }
  if (persist) await json(manifestPath, manifest)
}

async function cacheCodepenAssets(manifest, persist = true) {
  const shared = sharedAssetCache
  for (const item of manifest.items.filter((record) => record.status === 'acquired')) {
    item.codepenAssets ??= []
    const queue = []
    queue.push(...(item.observedAssetUrls ?? []))
    for (const file of [...item.files, ...item.codepenAssets].filter(
      (record) => record.path && /\.(html|css|m?js)$/.test(record.path),
    )) {
      const text = await readFile(
        localFile(path.join(directory, item.slug, 'files'), file.path),
        'utf8',
      )
      queue.push(
        ...links(text, file.sourceUrl, file.path.endsWith('.html') ? 'html' : 'text/javascript'),
      )
    }
    const visited = new Set(item.codepenAssets.map((asset) => asset.sourceUrl))
    while (queue.length && visited.size < 512) {
      const url = queue.shift()
      const parsed = new URL(url)
      if (
        !['assets.codepen.io', 's.cdpn.io', 'codepen.io', 'public.codepenassets.com'].includes(
          parsed.hostname,
        ) ||
        visited.has(url) ||
        !/\.(js|css|png|jpe?g|gif|webp|avif|svg|woff2?|ttf|otf|mp3|mp4|webm)$/i.test(
          parsed.pathname,
        )
      )
        continue
      visited.add(url)
      try {
        let cached = shared.get(url)
        if (!cached) {
          if (parsed.hostname === 'codepen.io') cached = await publicCompiledDependency(url)
          else cached = { bytes: Buffer.from(await (await request(url)).arrayBuffer()) }
          const bytes = cached.bytes
          if (bytes.length > 5000000) throw new Error('ASSET_TOO_LARGE')
          shared.set(url, cached)
          if (shared.size > 128) shared.delete(shared.keys().next().value)
        }
        const { bytes, ...provenance } = cached
        const servedPath =
          '/__codepen_assets__/' + digest(url).slice(0, 24) + path.extname(parsed.pathname)
        const target = localFile(path.join(directory, item.slug, 'files'), servedPath)
        await mkdir(path.dirname(target), { recursive: true })
        await writeFile(target, bytes)
        item.codepenAssets.push({
          sourceUrl: url,
          path: servedPath,
          sha256: digest(bytes),
          bytes: bytes.length,
          ...provenance,
        })
        if (/\.(js|css|svg)$/i.test(parsed.pathname))
          queue.push(...links(bytes.toString('utf8'), url, 'text/javascript'))
      } catch (error) {
        item.codepenAssets.push({ sourceUrl: url, failureCode: error.message })
        if (error.message.startsWith('ACQUISITION_STOP_')) break
      }
    }
  }
  if (persist) await json(manifestPath, manifest)
}

export async function prepareSnapshotDependencies(items) {
  for (const item of items) {
    const origins = new Set(item.externalOrigins)
    for (const file of item.files.filter((entry) => /\.(html|css|m?js)$/.test(entry.path))) {
      const text = await readFile(
        localFile(path.join(directory, item.slug, 'files'), file.path),
        'utf8',
      )
      for (const resource of links(
        text,
        file.sourceUrl,
        file.path.endsWith('.html') ? 'html' : 'javascript',
      )) {
        const url = new URL(resource)
        if (url.protocol === 'https:' && !codepenHost(url.hostname)) origins.add(url.origin)
      }
    }
    item.externalOrigins = [...origins].sort()
  }
  const manifest = { items }
  await cacheCodepenAssets(manifest, false)
  for (const item of items) {
    const origins = new Set(item.externalOrigins)
    for (const asset of (item.codepenAssets ?? []).filter(
      (file) => file.path && /\.(css|m?js|svg)$/.test(file.path),
    )) {
      const text = await readFile(
        localFile(path.join(directory, item.slug, 'files'), asset.path),
        'utf8',
      )
      for (const resource of links(
        text,
        asset.sourceUrl,
        asset.path.endsWith('.css') ? 'text/css' : 'javascript',
      )) {
        const url = new URL(resource)
        if (url.protocol === 'https:' && !codepenHost(url.hostname)) origins.add(url.origin)
      }
    }
    item.externalOrigins = [...origins].sort()
  }
  await enrichStyles(manifest, false)
  await cacheCodepenAssets(manifest, false)
  return manifest.items
}

async function verify() {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  preserveAccessBlocks(manifest.items)
  for (const item of manifest.items.filter((record) => record.status === 'acquired')) {
    const extra = new Set()
    for (const file of item.files.filter((record) => /\.(html|m?js)$/.test(record.path))) {
      const text = await readFile(
        localFile(path.join(directory, item.slug, 'files'), file.path),
        'utf8',
      )
      for (const url of links(
        text,
        file.sourceUrl,
        file.path.endsWith('.html') ? 'html' : 'javascript',
      )) {
        const parsed = new URL(url)
        if (
          parsed.origin === item.rawOrigin &&
          /\.txt$/.test(parsed.pathname) &&
          !item.files.some((file) => file.path === parsed.pathname)
        )
          extra.add(url)
      }
    }
    for (const url of [...extra].slice(0, 8)) {
      try {
        const response = await request(url)
        const bytes = Buffer.from(await response.arrayBuffer())
        if (bytes.length > 500000) throw new Error('TEXT_FILE_TOO_LARGE')
        const pathname = new URL(url).pathname
        await writeFile(localFile(path.join(directory, item.slug, 'files'), pathname), bytes)
        item.files.push({
          path: pathname,
          sourceUrl: url,
          contentType: response.headers.get('content-type'),
          bytes: bytes.length,
          sha256: digest(bytes),
        })
      } catch (error) {
        item.repairFailure = error.message
        if (error.message.startsWith('ACQUISITION_STOP_')) break
      }
    }
  }
  await cacheCodepenAssets(manifest)
  await enrichStyles(manifest)
  const targets = manifest.items
    .filter(
      (item) =>
        item.status === 'acquired' &&
        (!process.env.PILOT_SLUGS || process.env.PILOT_SLUGS.split(',').includes(item.slug)),
    )
    .slice(0, fullCatalog ? Infinity : 24)
  let current
  const server = createServer(async (req, res) => {
    try {
      if (req.url === '/__pilot__') {
        res.writeHead(200, { 'Content-Type': 'text/html' })
        res.end(
          '<style>html,body{margin:0;height:100%;overflow:hidden}iframe{width:100%;height:100%;border:0}</style><iframe sandbox="allow-scripts" title="자체 실행 검증"></iframe>',
        )
        return
      }
      const url = new URL(req.url, 'http://localhost')
      const file = localFile(
        path.join(directory, current.slug, 'files'),
        url.pathname === '/' ? '/index.html' : url.pathname,
      )
      let bytes = await readFile(file)
      if (/\.(html|css|m?js|svg)$/.test(file)) {
        let text = bytes.toString('utf8')
        for (const asset of current.codepenAssets ?? []) {
          if (asset.path) text = text.replaceAll(asset.sourceUrl, asset.path)
        }
        bytes = Buffer.from(text)
      }
      const policy = [
        "default-src 'none'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self'",
        "connect-src 'self'",
        "media-src 'self'",
        "frame-src 'self' about:",
        "base-uri 'self'",
        "form-action 'none'",
      ]
      const allowedOrigins = current.externalOrigins.filter(
        (origin) => !codepenHost(new URL(origin).hostname),
      )
      const csp = policy
        .map((directive) =>
          /^(script|style|img|font|connect|media)-src/.test(directive)
            ? directive + ' ' + allowedOrigins.join(' ')
            : directive,
        )
        .join('; ')
      res.writeHead(200, {
        'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream',
        'Access-Control-Allow-Origin': '*',
        'Content-Security-Policy': csp,
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'no-store',
      })
      res.end(bytes)
    } catch {
      res.writeHead(404)
      res.end('Not found')
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const origin = 'http://127.0.0.1:' + server.address().port
  const browser = await chromium.launch()
  let results = []
  if (fullCatalog && process.env.PILOT_SLUGS) {
    try {
      const previous = JSON.parse(await readFile(reportPath, 'utf8'))
      const tested = new Set(targets.map((item) => item.slug))
      results = previous.results.filter((item) => !tested.has(item.slug))
    } catch {
      /* 첫 부분 검증 */
    }
  }
  try {
    for (const item of targets) {
      current = item
      const result = {
        slug: item.slug,
        runtimeStatus: 'not-tested',
        comparisonStatus: 'not-tested',
        viewports: [],
      }
      results.push(result)
      if (item.status !== 'acquired') {
        result.failureCode = 'SOURCE_NOT_ACQUIRED'
        continue
      }
      const context = await browser.newContext()
      try {
        await context.addInitScript(() => {
          let seed = 42
          Math.random = () => {
            seed = (seed * 1664525 + 1013904223) >>> 0
            return seed / 4294967296
          }
        })
        for (const viewport of [
          { width: 1280, height: 800 },
          { width: 390, height: 844 },
        ]) {
          await context.setDefaultTimeout(30000)
          const evidence = path.join(directory, item.slug, 'evidence')
          await mkdir(evidence, { recursive: true })
          const capture = async (reference) => {
            const page = await context.newPage()
            await page.setViewportSize(viewport)
            const errors = []
            const blockedCodepen = []
            await page.route('**/*', async (route) => {
              const target = new URL(route.request().url())
              if (!reference && codepenHost(target.hostname)) {
                blockedCodepen.push(target.href)
                await route.abort()
              } else await route.continue()
            })
            page.on('pageerror', (error) => errors.push(error.message))
            page.on('response', (response) => {
              if (response.status() >= 400)
                errors.push('HTTP_' + response.status() + ': ' + response.url())
            })
            page.on('console', (message) => {
              if (message.type() === 'error') errors.push(message.text().slice(0, 250))
            })
            if (reference) {
              await page.goto(
                item.referenceUrl ??
                  item.rawOrigin.replace('.codepenusercontent.com', '.codepen.dev') + '/',
                { waitUntil: 'domcontentloaded' },
              )
            } else {
              await page.goto(origin + '/__pilot__')
              await page.locator('iframe').evaluate((frame, url) => {
                frame.src = url
              }, origin + '/index.html')
              await page.frameLocator('iframe').locator('body').waitFor({ state: 'attached' })
            }
            await page.waitForTimeout(2500)
            const frame = reference
              ? item.referenceFrame
                ? page.frameLocator(item.referenceFrame)
                : page
              : page.frameLocator('iframe')
            const content = await frame.locator('body').evaluate(() => ({
              children: document.body.children.length,
              text: document.body.innerText.slice(0, 200),
              overflow: document.documentElement.scrollWidth > innerWidth + 2,
            }))
            const buffer = await page.screenshot({ animations: 'allow', timeout: 30000 })
            await writeFile(
              path.join(evidence, (reference ? 'reference-' : 'local-') + viewport.width + '.png'),
              buffer,
            )
            await page.close()
            return { buffer, errors: [...new Set(errors)], blockedCodepen, content }
          }
          const local = await capture(false)
          const reference =
            process.env.PILOT_NO_REFERENCE === '1'
              ? { buffer: local.buffer, errors: ['REFERENCE_CAPTURE_PENDING'] }
              : await capture(true)
          const a = PNG.sync.read(local.buffer)
          const b = PNG.sync.read(reference.buffer)
          const difference = new PNG({ width: a.width, height: a.height })
          const referenceAvailable = reference.errors.length === 0
          const ratio = referenceAvailable
            ? pixelmatch(a.data, b.data, difference.data, a.width, a.height, { threshold: 0.15 }) /
              (a.width * a.height)
            : null
          await writeFile(
            path.join(evidence, 'diff-' + viewport.width + '.png'),
            PNG.sync.write(difference),
          )
          result.viewports.push({
            ...viewport,
            localErrors: local.errors,
            referenceErrors: reference.errors,
            blockedCodepenRequests: local.blockedCodepen.length,
            localContent: local.content,
            differingPixelRatio: ratio,
            runtimePassed:
              local.errors.length === 0 &&
              !local.blockedCodepen.length &&
              local.content.children > 0,
            pixelComparisonPassed: referenceAvailable && ratio !== null && ratio <= 0.05,
          })
        }
        result.runtimeStatus = result.viewports.every((view) => view.runtimePassed)
          ? 'passed'
          : 'failed'
        result.comparisonStatus = result.viewports.some((view) => view.referenceErrors.length)
          ? 'reference-unavailable'
          : result.viewports.every((view) => view.pixelComparisonPassed)
            ? 'passed'
            : 'review-required'
        console.log('verified', item.slug, result.runtimeStatus, result.comparisonStatus)
      } catch (error) {
        result.runtimeStatus = 'failed'
        result.failureCode = error.message
        console.log('failed verification', item.slug, error.message.slice(0, 120))
      } finally {
        await context.close()
      }
      await json(reportPath, { checkedAt: new Date().toISOString(), complete: false, results })
    }
  } finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
  }
  const report = {
    checkedAt: new Date().toISOString(),
    complete: true,
    sourceCandidates: manifest.items.length,
    acquisitionFailures: manifest.items.filter((item) => item.status === 'failed').length,
    sourceBlocked: manifest.items.filter((item) => item.status === 'blocked').length,
    pending: manifest.items.filter((item) => item.status === 'pending').length,
    selected: targets.length,
    acquired: manifest.items.filter((item) => item.status === 'acquired').length,
    runtimePassed: results.filter((item) => item.runtimeStatus === 'passed').length,
    pixelComparisonPassed: results.filter((item) => item.comparisonStatus === 'passed').length,
    readyForExpansion:
      results.length >= 20 &&
      (!fullCatalog || results.length === manifest.items.length) &&
      results.every(
        (item) => item.runtimeStatus === 'passed' && item.comparisonStatus === 'passed',
      ),
    results,
  }
  await json(reportPath, report)
  console.log(JSON.stringify({ ...report, results: undefined }, null, 2))
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.argv[2] === 'acquire') await acquire()
  else if (process.argv[2] === 'verify') await verify()
  else throw new Error('사용법: node scripts/raw-pilot.mjs acquire | verify')
}
