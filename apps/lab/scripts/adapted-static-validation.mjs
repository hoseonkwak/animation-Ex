/* global document, getComputedStyle, requestAnimationFrame, innerWidth, innerHeight */
import { Buffer } from 'node:buffer'
import { URL } from 'node:url'
import { readFile, writeFile, mkdir, realpath, lstat, readdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { setTimeout as delay } from 'node:timers/promises'
import { setTimeout, clearTimeout } from 'node:timers'
import { chromium } from '@playwright/test'
import { parse } from 'parse5'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
import {
  inspectAutomaticStaticSemantics,
  assertAutomaticStaticObservation,
} from './automatic-interaction-profiles.mjs'
import {
  inspectAutomaticStaticSemanticsV2,
  assertAutomaticStaticObservationV2,
} from './automatic-interaction-profiles-v2.mjs'

export const ADAPTED_STATIC_VALIDATOR = 'adapted-original-static-v1'
export const ADAPTED_STATIC_PROFILES = Object.freeze([
  Object.freeze({
    slug: 'pen-01m9csqxknpbxktf9hxhrn443e',
    canonicalUrl: 'https://codepen.io/editor/chriscoyier/pen/01a04915-efec-7329-b286-6ab5c99b1819',
    sourceSignature: 'c8a3237714623dfdaa40968595adc674d23a7ecf8f4d399c3e48e8ed4221288c',
    id: 'adapted-sora-monthly-report',
    selectors: ['div[style*="font-family:Sora"]'],
  }),
  Object.freeze({
    slug: 'pen-01m9csqvrcm6g8wsw3v808gsmm',
    canonicalUrl: 'https://codepen.io/editor/chriscoyier/pen/01a04996-c7e8-778c-a054-536a7c7c6b14',
    sourceSignature: 'ba77a472e7c47dd1096fe37c1fa02230ed38e7e3259caebbcec4115f3d955fbf',
    id: 'adapted-css-history-timeline',
    selectors: ['h1', 'p', 'code', 'figure.mermaid-diagram svg#mermaid-fence-0'],
  }),
])
const sha = (b) => createHash('sha256').update(b).digest('hex')
const must = (ok, code) => {
  if (!ok) throw Object.assign(new Error(code), { code })
}
const sortPaths = (rows) =>
  [...rows].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
export function resolveAdaptedStaticProfile(artifact) {
  return (
    ADAPTED_STATIC_PROFILES.find(
      (p) =>
        p.slug === artifact?.slug &&
        p.canonicalUrl === artifact.canonicalUrl &&
        p.sourceSignature === artifact.sourceSignature,
    ) ?? null
  )
}
const relative = (value) => {
  must(
    typeof value === 'string' &&
      /^\/[A-Za-z0-9_./-]+$/.test(value) &&
      !value.includes('//') &&
      !value.split('/').some((s) => s === '.' || s === '..'),
    'ADAPTED_UNSAFE_PATH',
  )
  return value.slice(1)
}
async function fileAt(root, name) {
  const base = await realpath(root),
    file = path.join(base, relative(name)),
    resolved = await realpath(file),
    stat = await lstat(file)
  must(
    resolved.startsWith(base + path.sep) &&
      !stat.isSymbolicLink() &&
      stat.isFile() &&
      stat.size <= 4 * 1024 * 1024,
    'ADAPTED_UNSAFE_FILE',
  )
  return readFile(file)
}
async function walk(root, prefix = '') {
  const files = []
  for (const item of await readdir(path.join(root, prefix), { withFileTypes: true })) {
    must(!item.isSymbolicLink(), 'ADAPTED_UNSAFE_FILE')
    const name = prefix + '/' + item.name
    if (item.isDirectory()) files.push(...(await walk(root, name)))
    else {
      must(item.isFile(), 'ADAPTED_UNSAFE_FILE')
      files.push(name)
    }
  }
  return files.sort()
}
function visit(node, fn) {
  fn(node)
  for (const c of node.childNodes ?? []) visit(c, fn)
  if (node.content) visit(node.content, fn)
}
export function assertAdaptedStaticHtml(text) {
  visit(parse(text), (node) => {
    must(
      !['script', 'iframe', 'object', 'embed', 'form', 'video', 'audio'].includes(node.tagName),
      'ADAPTED_NONSTATIC_HTML',
    )
    for (const attr of node.attrs ?? []) {
      must(
        !/^on/i.test(attr.name) && !/^\s*javascript:/i.test(attr.value),
        'ADAPTED_NONSTATIC_HTML',
      )
      must(!['srcdoc', 'action', 'formaction'].includes(attr.name), 'ADAPTED_NONSTATIC_HTML')
    }
  })
}
export function applyAdaptedStaticResourceEdits(bytes, transform, allowedUrls, sourceUrl) {
  const targetFor = (value) => {
    try {
      return allowedUrls.get(sourceUrl ? new URL(value, sourceUrl).href : value)
    } catch {
      return undefined
    }
  }
  must(
    transform.offsetUnit === 'utf16-code-units' && Array.isArray(transform.edits),
    'ADAPTED_EDIT_POLICY_INVALID',
  )
  if (transform.edits.length === 0) return bytes
  const text = bytes.toString('utf8')
  must(Buffer.from(text).equals(bytes), 'ADAPTED_EDIT_ENCODING_INVALID')
  let cursor = 0,
    result = ''
  for (const e of transform.edits) {
    must(
      Number.isSafeInteger(e.start) &&
        Number.isSafeInteger(e.end) &&
        e.start >= cursor &&
        e.end > e.start &&
        e.end <= text.length,
      'ADAPTED_EDIT_OFFSET_INVALID',
    )
    const old = text.slice(e.start, e.end)
    if (e.reason === 'html-resource-attribute') {
      const a = /^(href|src)=(['"])([\s\S]*)\2$/.exec(old),
        b = /^(href|src)=(['"])([\s\S]*)\2$/.exec(e.replacement)
      must(a && b && a[1] === b[1] && targetFor(a[3]) === b[3], 'ADAPTED_EDIT_NOT_RESOURCE')
    } else if (e.reason === 'css-resource-url') {
      const read = (v) => /^url\(\s*['"]?([^'"()]+)['"]?\s*\)$/i.exec(v)?.[1]
      must(
        targetFor(read(old)) === read(e.replacement) && read(e.replacement),
        'ADAPTED_EDIT_NOT_RESOURCE',
      )
    } else if (e.reason === 'html-nonruntime-preconnect-remove') {
      const node = parse(old)
        .childNodes.find((n) => n.tagName === 'html')
        ?.childNodes.find((n) => n.tagName === 'head')?.childNodes
      must(
        e.replacement === '' &&
          node?.length === 1 &&
          node[0].tagName === 'link' &&
          node[0].attrs.every((a) => ['href', 'rel', 'crossorigin'].includes(a.name)) &&
          node[0].attrs.some(
            (a) => a.name === 'rel' && ['preconnect', 'dns-prefetch'].includes(a.value),
          ),
        'ADAPTED_EDIT_NOT_RESOURCE',
      )
    } else must(false, 'ADAPTED_EDIT_POLICY_INVALID')
    result += text.slice(cursor, e.start) + e.replacement
    cursor = e.end
  }
  return Buffer.from(result + text.slice(cursor))
}
export async function auditAdaptedStaticArtifact(artifact) {
  must(resolveAdaptedStaticProfile(artifact), 'ADAPTED_PROFILE_SOURCE_CHANGED')
  must(
    /^[a-z0-9-]+$/.test(artifact.slug) && /^[a-f0-9]{20,64}$/.test(artifact.version),
    'ADAPTED_IDENTITY_INVALID',
  )
  must(
    Array.isArray(artifact.files) && artifact.files.length >= 5 && artifact.files.length <= 40,
    'ADAPTED_FILES_INVALID',
  )
  const files = sortPaths(artifact.files),
    buffers = new Map()
  must(
    new Set(files.map((f) => f.path)).size === files.length &&
      sha(JSON.stringify(files)) === artifact.artifactSha256,
    'ADAPTED_ARTIFACT_HASH_CHANGED',
  )
  let bytes = 0
  for (const row of files) {
    const data = await fileAt(artifact.directory, row.path)
    must(data.length === row.bytes && sha(data) === row.sha256, 'ADAPTED_FILE_HASH_CHANGED')
    must(
      /\.(html|css|woff2?|ttf|otf|txt|json|svg)$/.test(row.path),
      'ADAPTED_FILE_TYPE_UNSUPPORTED',
    )
    bytes += data.length
    buffers.set(row.path, data)
    if (row.path.endsWith('.html') || row.path.endsWith('.svg'))
      assertAdaptedStaticHtml(data.toString('utf8'))
  }
  must(
    bytes <= 10 * 1024 * 1024 &&
      JSON.stringify(await walk(artifact.directory)) ===
        JSON.stringify(files.map((f) => f.path).sort()),
    'ADAPTED_FILE_INVENTORY_CHANGED',
  )
  for (const name of [
    '/index.html',
    '/SOURCE_MANIFEST.json',
    '/RECONSTRUCTION.json',
    '/LICENSE.txt',
  ])
    must(buffers.has(name), 'ADAPTED_METADATA_MISSING')
  const metadata = JSON.parse(buffers.get('/SOURCE_MANIFEST.json')),
    reconstruction = JSON.parse(buffers.get('/RECONSTRUCTION.json'))
  for (const record of [metadata, reconstruction]) {
    must(
      (record.decision === 'D-088' ||
        (record.decision === 'D-080' && record.adaptationDecision === 'D-088')) &&
        record.kind === 'adapted-original' &&
        record.sourceCodeCopied === true &&
        record.displayKind === 'static' &&
        record.originalComparison === 'not-verified',
      'ADAPTED_CLAIM_INVALID',
    )
    must(record.referenceStatus === 'not-verified', 'ADAPTED_CLAIM_INVALID')
  }
  must(
    metadata.slug === artifact.slug &&
      metadata.version === artifact.version &&
      metadata.canonicalUrl === artifact.canonicalUrl &&
      metadata.sourceSignature === artifact.sourceSignature &&
      metadata.licenseCode === 'MIT',
    'ADAPTED_METADATA_UNBOUND',
  )
  must(
    /MIT License/.test(buffers.get('/LICENSE.txt').toString()) &&
      buffers.get('/LICENSE.txt').includes(Buffer.from(artifact.canonicalUrl)),
    'ADAPTED_LICENSE_MISSING',
  )
  must(
    Array.isArray(metadata.changes) &&
      metadata.changes.length > 0 &&
      /^[a-f0-9]{64}$/.test(metadata.policySha256),
    'ADAPTED_CHANGES_MISSING',
  )
  must(
    Array.isArray(metadata.sourceFiles) &&
      sha(
        JSON.stringify(
          sortPaths(metadata.sourceFiles).map(({ path, sha256 }) => ({ path, sha256 })),
        ),
      ) === artifact.sourceSignature,
    'ADAPTED_SOURCE_HASH_CHANGED',
  )
  must(
    Array.isArray(metadata.vendorFiles) && metadata.vendorFiles.length > 0,
    'ADAPTED_FIXED_FONTS_MISSING',
  )
  const planBytes = await readFile(artifact.planPath),
    plan = JSON.parse(planBytes)
  must(
    plan.slug === artifact.slug &&
      plan.version === artifact.version &&
      plan.sourceSignature === artifact.sourceSignature &&
      JSON.stringify(plan.sourceFiles) === JSON.stringify(metadata.sourceFiles) &&
      JSON.stringify(plan.vendorFiles) === JSON.stringify(metadata.vendorFiles),
    'ADAPTED_PLAN_UNBOUND',
  )
  must(
    sha(JSON.stringify({ policy: metadata.policy, helperSha256: metadata.helperSha256 })) ===
      metadata.policySha256 && plan.policySha256 === metadata.policySha256,
    'ADAPTED_POLICY_CHANGED',
  )
  must(
    metadata.helperSha256 ===
      sha(await readFile(new URL('./prepare-legacy74-fixed-font-static.mjs', import.meta.url))) &&
      plan.helperSha256 === metadata.helperSha256,
    'ADAPTED_PACKAGER_CHANGED',
  )
  must(
    artifact.version ===
      sha(
        JSON.stringify({
          slug: artifact.slug,
          sourceSignature: artifact.sourceSignature,
          vendorFiles: metadata.vendorFiles,
          licenses: metadata.licenses,
          policySha256: metadata.policySha256,
        }),
      ).slice(0, 20),
    'ADAPTED_VERSION_UNBOUND',
  )
  const sourceRows = [...metadata.sourceFiles, ...metadata.vendorFiles],
    allowedUrls = new Map(
      sourceRows.map((r) => [r.url, '/runtime/' + artifact.slug + '/' + artifact.version + r.path]),
    )
  must(
    metadata.fileTransforms.length === sourceRows.length &&
      new Set(metadata.fileTransforms.map((t) => t.path)).size === sourceRows.length,
    'ADAPTED_TRANSFORM_COVERAGE',
  )
  for (const source of sourceRows) {
    const isVendor = metadata.vendorFiles.includes(source),
      root = isVendor ? path.dirname(artifact.planPath) : artifact.sourceDirectory
    const original = await fileAt(root, source.path),
      target = buffers.get(source.path),
      transform = metadata.fileTransforms.find((t) => t.path === source.path)
    must(
      original.length === source.bytes &&
        sha(original) === source.sha256 &&
        transform?.sourceSha256 === source.sha256 &&
        transform.transformedSha256 === sha(target),
      'ADAPTED_SOURCE_TRANSFORM_CHANGED',
    )
    const adapted = applyAdaptedStaticResourceEdits(original, transform, allowedUrls, source.url)
    must(adapted.equals(target), 'ADAPTED_TRANSFORM_BYTES_CHANGED')
    if (isVendor) {
      must(
        source.licenseCode === 'OFL-1.1' && source.licensePaths?.length > 0,
        'ADAPTED_FONT_LICENSE_INVALID',
      )
      for (const name of source.licensePaths) {
        const license = buffers.get(name),
          record = metadata.licenses.find((r) => r.path === name)
        must(
          license &&
            record &&
            license.length === record.bytes &&
            sha(license) === record.sha256 &&
            /SIL OPEN FONT LICENSE/.test(license.toString()),
          'ADAPTED_FONT_LICENSE_INVALID',
        )
      }
    }
  }
  return {
    metadata,
    reconstruction,
    buffers,
    files,
    metadataSha256: sha(buffers.get('/SOURCE_MANIFEST.json')),
    planSha256: sha(planBytes),
  }
}
async function startServer(artifact, buffers) {
  const prefix = '/runtime/' + artifact.slug + '/' + artifact.version + '/'
  let origin
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.otf': 'font/otf',
    '.svg': 'image/svg+xml',
  }
  const server = createServer((q, r) => {
    if (!['GET', 'HEAD'].includes(q.method)) {
      r.writeHead(405)
      r.end()
      return
    }
    const url = new URL(q.url, 'http://127.0.0.1')
    if (url.search || url.hash) {
      r.writeHead(404)
      r.end()
      return
    }
    if (url.pathname === '/__adapted_static__') {
      r.writeHead(200, {
        'Content-Type': 'text/html',
        'Content-Security-Policy':
          "default-src 'none'; style-src 'unsafe-inline'; frame-src " +
          origin +
          "; base-uri 'none'; form-action 'none'",
      })
      r.end(
        q.method === 'HEAD'
          ? ''
          : '<!doctype html><style>html,body{margin:0;width:100%;height:100%}iframe{display:block;border:0;width:100vw;height:100vh}</style><iframe title="adapted-static" sandbox="allow-scripts"></iframe>',
      )
      return
    }
    const name =
      url.pathname === prefix
        ? '/index.html'
        : url.pathname.startsWith(prefix)
          ? '/' + url.pathname.slice(prefix.length)
          : null
    if (!buffers.has(name)) {
      r.writeHead(404)
      r.end()
      return
    }
    const data = buffers.get(name)
    r.writeHead(200, {
      'Content-Type': mime[path.extname(name)] ?? 'application/octet-stream',
      'Content-Length': data.length,
      'Content-Security-Policy': internalPreviewPolicy(origin + prefix, []),
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    r.end(q.method === 'HEAD' ? undefined : data)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  origin = 'http://127.0.0.1:' + server.address().port
  return { server, origin, prefix }
}
async function inspect(artifact, frame) {
  const profile = resolveAdaptedStaticProfile(artifact)
  const semantic =
    profile.id === 'adapted-sora-monthly-report'
      ? await inspectAutomaticStaticSemantics(artifact, frame)
      : await inspectAutomaticStaticSemanticsV2(artifact, frame)
  if (profile.id === 'adapted-sora-monthly-report')
    assertAutomaticStaticObservation(artifact, semantic)
  else assertAutomaticStaticObservationV2(artifact, semantic)
  const layout = await frame.evaluate((selectors) => {
    const rect = (e) => {
      const r = e.getBoundingClientRect()
      return { x: r.x, y: r.y, width: r.width, height: r.height }
    }
    return {
      viewport: { width: innerWidth, height: innerHeight },
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      visibleText: document.body.innerText.replace(/\s+/g, ' ').trim(),
      runningAnimations: document
        .getAnimations()
        .filter((a) => a.playState === 'running' || a.playState === 'pending').length,
      elements: selectors.flatMap((s) =>
        [...document.querySelectorAll(s)].map((e) => ({
          selector: s,
          text: e.textContent.trim(),
          rect: rect(e),
          fontFamily: getComputedStyle(e).fontFamily,
          fontSize: getComputedStyle(e).fontSize,
          display: getComputedStyle(e).display,
        })),
      ),
      fonts: [...document.fonts]
        .filter((f) => f.status === 'loaded')
        .map((f) => ({ family: f.family, weight: f.weight, status: f.status })),
    }
  }, profile.selectors)
  must(layout.runningAnimations === 0, 'ADAPTED_NOT_STATIC')
  must(
    layout.visibleText.length > 20 &&
      layout.elements.length > 0 &&
      layout.elements.every((e) => e.rect.width > 0 && e.rect.height > 0 && e.display !== 'none'),
    'ADAPTED_EMPTY_RENDER',
  )
  must(
    layout.documentWidth <= layout.viewport.width + 1 &&
      layout.bodyWidth <= layout.viewport.width + 1,
    'ADAPTED_HORIZONTAL_OVERFLOW',
  )
  return { semantic, layout }
}
export function assertAdaptedStaticRoundtrip(states) {
  const [before, reflow, returned] = states
  must(
    states.length === 3 && states.every((s) => s?.layout?.elements?.length > 0),
    'ADAPTED_REFLOW_EVIDENCE_MISSING',
  )
  const sameContent = (a, b) =>
    a.visibleText === b.visibleText &&
    JSON.stringify(a.elements.map((e) => [e.selector, e.text, e.fontFamily])) ===
      JSON.stringify(b.elements.map((e) => [e.selector, e.text, e.fontFamily]))
  must(
    sameContent(before.layout, reflow.layout) && sameContent(before.layout, returned.layout),
    'ADAPTED_CONTENT_CHANGED',
  )
  must(
    before.layout.viewport.width !== reflow.layout.viewport.width &&
      JSON.stringify(before.layout.viewport) === JSON.stringify(returned.layout.viewport),
    'ADAPTED_VIEWPORT_ROUNDTRIP_FAILED',
  )
  must(
    before.layout.elements.some(
      (e, i) =>
        Math.abs(e.rect.width - reflow.layout.elements[i].rect.width) > 5 ||
        Math.abs(e.rect.height - reflow.layout.elements[i].rect.height) > 5 ||
        e.fontSize !== reflow.layout.elements[i].fontSize,
    ),
    'ADAPTED_CONTENT_DID_NOT_REFLOW',
  )
  must(
    before.layout.elements.every(
      (e, i) =>
        Object.keys(e.rect).every(
          (key) => Math.abs(e.rect[key] - returned.layout.elements[i].rect[key]) <= 1,
        ) && e.fontSize === returned.layout.elements[i].fontSize,
    ),
    'ADAPTED_LAYOUT_DID_NOT_RETURN',
  )
  return true
}
async function observeRow(browser, artifact, stage, viewport, restart, outputDirectory) {
  const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 1,
    }),
    errors = [],
    blockedRequests = [],
    requested = []
  await context.route('**/*', (route) => {
    const q = route.request(),
      u = new URL(q.url())
    const name =
      u.pathname === stage.prefix
        ? '/index.html'
        : u.pathname.startsWith(stage.prefix)
          ? '/' + u.pathname.slice(stage.prefix.length)
          : null
    if (
      u.origin === stage.origin &&
      !u.search &&
      ['GET', 'HEAD'].includes(q.method()) &&
      (u.pathname === '/__adapted_static__' || stage.buffers.has(name))
    ) {
      requested.push(u.pathname)
      return route.continue()
    }
    blockedRequests.push({ url: q.url(), method: q.method() })
    return route.abort()
  })
  await context.routeWebSocket('**/*', (socket) => {
    blockedRequests.push({ url: socket.url(), method: 'WEBSOCKET' })
    socket.close()
  })
  const page = await context.newPage()
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push('HTTP ' + r.status() + ' ' + r.url())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  try {
    await page.goto(stage.origin + '/__adapted_static__', { waitUntil: 'load', timeout: 10000 })
    const iframe = page.locator('iframe')
    must((await iframe.getAttribute('sandbox')) === 'allow-scripts', 'ADAPTED_SANDBOX_CHANGED')
    const navigation = page.waitForEvent('framenavigated', {
      predicate: (f) => f.url() === stage.origin + stage.prefix,
      timeout: 10000,
    })
    await iframe.evaluate((e, src) => {
      e.src = src
    }, stage.origin + stage.prefix)
    const frame = await navigation
    const states = [],
      captures = []
    for (const [i, size] of [
      viewport,
      viewport.width === 1280 ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      viewport,
    ].entries()) {
      await page.setViewportSize(size)
      await frame.waitForLoadState('load', { timeout: 10000 })
      await frame.evaluate(() => document.fonts.ready)
      await frame.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      await delay(120)
      const state = await inspect(artifact, frame),
        data = await page.screenshot(),
        png = PNG.sync.read(data),
        name = ['baseline', 'reflow', 'returned'][i]
      must(png.width === size.width && png.height === size.height, 'ADAPTED_CAPTURE_DIMENSIONS')
      let foregroundPixels = 0
      for (let k = 4; k < png.data.length; k += 4)
        if (
          Math.abs(png.data[k] - png.data[0]) +
            Math.abs(png.data[k + 1] - png.data[1]) +
            Math.abs(png.data[k + 2] - png.data[2]) >
          30
        )
          foregroundPixels++
      must(foregroundPixels >= 32, 'ADAPTED_EMPTY_CAPTURE')
      const file = path.join(
        outputDirectory,
        `${viewport.width}x${viewport.height}-${restart}-${name}.png`,
      )
      await writeFile(file, data)
      captures.push({
        foregroundPixels,
        name,
        path: file,
        sha256: sha(data),
        bytes: data.length,
        width: png.width,
        height: png.height,
      })
      states.push(state)
    }
    assertAdaptedStaticRoundtrip(states)
    const first = PNG.sync.read(await readFile(captures[0].path)),
      last = PNG.sync.read(await readFile(captures[2].path)),
      differentPixels = pixelmatch(first.data, last.data, null, first.width, first.height, {
        threshold: 0.1,
      }),
      ratio = differentPixels / (first.width * first.height)
    must(ratio <= 0.005, 'ADAPTED_CAPTURE_DID_NOT_RETURN')
    if (errors.length || blockedRequests.length)
      throw Object.assign(new Error('ADAPTED_RUNTIME_ERRORS'), {
        code: 'ADAPTED_RUNTIME_ERRORS',
        details: { viewport, restart, errors, blockedRequests },
      })
    return {
      viewport,
      restart,
      sandbox: 'allow-scripts',
      displayKind: 'static',
      originalComparison: 'not-verified',
      states,
      captures,
      roundtripPixelDifference: ratio,
      staticRenderVerified: true,
      responsiveRoundtripVerified: true,
      errors,
      blockedRequests,
      requested,
    }
  } finally {
    await context.close()
  }
}
export async function assertAdaptedStaticProof(artifact, proof, { captureRoot } = {}) {
  must(
    proof?.complete === true &&
      proof.validator === ADAPTED_STATIC_VALIDATOR &&
      proof.decision === 'D-088' &&
      proof.kind === 'adapted-original' &&
      proof.displayKind === 'static' &&
      proof.originalComparison === 'not-verified' &&
      !Object.hasOwn(proof, 'activityObserved'),
    'ADAPTED_PROOF_CLAIM_INVALID',
  )
  for (const key of ['slug', 'version', 'sourceSignature', 'artifactSha256', 'canonicalUrl'])
    must(proof[key] === artifact[key], 'ADAPTED_PROOF_UNBOUND')
  must(
    proof.validatorSourceSha256 === sha(await readFile(import.meta.filename)),
    'ADAPTED_VALIDATOR_CHANGED',
  )
  const moduleNames = [
    'automatic-interaction-profiles.mjs',
    'automatic-interaction-profiles-v2.mjs',
  ]
  must(proof.semanticModules?.length === moduleNames.length, 'ADAPTED_SEMANTICS_UNBOUND')
  for (const name of moduleNames) {
    const expectedSha = sha(await readFile(new URL(name, import.meta.url)))
    must(
      proof.semanticModules.some((m) => m.name === name && m.sha256 === expectedSha),
      'ADAPTED_SEMANTICS_UNBOUND',
    )
  }
  const audited = await auditAdaptedStaticArtifact(artifact)
  must(
    proof.metadataSha256 === audited.metadataSha256 && proof.planSha256 === audited.planSha256,
    'ADAPTED_PROOF_METADATA_CHANGED',
  )
  must(
    proof.profile?.id === resolveAdaptedStaticProfile(artifact)?.id &&
      proof.profile.sourceSignature === artifact.sourceSignature &&
      proof.profile.canonicalUrl === artifact.canonicalUrl,
    'ADAPTED_PROFILE_UNBOUND',
  )
  must(proof.rows?.length === 4, 'ADAPTED_FOUR_ROWS_REQUIRED')
  const expected = new Set(['1280x800:1', '1280x800:2', '390x844:1', '390x844:2']),
    root = captureRoot ? await realpath(captureRoot) : null
  for (const row of proof.rows) {
    const key = row.viewport?.width + 'x' + row.viewport?.height + ':' + row.restart
    must(
      expected.delete(key) &&
        row.sandbox === 'allow-scripts' &&
        row.displayKind === 'static' &&
        row.originalComparison === 'not-verified' &&
        row.staticRenderVerified === true &&
        row.responsiveRoundtripVerified === true &&
        row.errors?.length === 0 &&
        row.blockedRequests?.length === 0 &&
        !Object.hasOwn(row, 'activityObserved'),
      'ADAPTED_ROW_INVALID',
    )
    assertAdaptedStaticRoundtrip(row.states)
    for (const state of row.states) {
      must(
        state.layout.runningAnimations === 0 &&
          state.layout.documentWidth <= state.layout.viewport.width + 1 &&
          state.layout.bodyWidth <= state.layout.viewport.width + 1,
        'ADAPTED_ROW_INVALID',
      )
      if (proof.profile.id === 'adapted-sora-monthly-report')
        assertAutomaticStaticObservation(artifact, state.semantic)
      else assertAutomaticStaticObservationV2(artifact, state.semantic)
    }
    must(
      row.captures?.length === 3 &&
        JSON.stringify(row.captures.map((c) => c.name)) ===
          JSON.stringify(['baseline', 'reflow', 'returned']),
      'ADAPTED_CAPTURES_MISSING',
    )
    const pngs = []
    for (let i = 0; i < row.captures.length; i++) {
      const capture = row.captures[i],
        file = await realpath(capture.path)
      must(!root || file.startsWith(root + path.sep), 'ADAPTED_CAPTURE_PATH_ESCAPE')
      const data = await readFile(file)
      must(data.length === capture.bytes && sha(data) === capture.sha256, 'ADAPTED_CAPTURE_CHANGED')
      let png
      try {
        png = PNG.sync.read(data, { checkCRC: true })
      } catch {
        must(false, 'ADAPTED_CAPTURE_CHANGED')
      }
      must(
        data.length === capture.bytes &&
          sha(data) === capture.sha256 &&
          png.width === capture.width &&
          png.height === capture.height &&
          png.width === row.states[i].layout.viewport.width &&
          png.height === row.states[i].layout.viewport.height &&
          capture.foregroundPixels >= 32,
        'ADAPTED_CAPTURE_CHANGED',
      )
      pngs.push(png)
    }
    const [a, , b] = pngs,
      actual =
        pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.1 }) /
        (a.width * a.height)
    must(
      actual <= 0.005 && actual === row.roundtripPixelDifference,
      'ADAPTED_CAPTURE_DID_NOT_RETURN',
    )
  }
  return true
}
export async function validateAdaptedStaticSnapshot(artifact, { outputDirectory } = {}) {
  const proof = {
    schemaVersion: 1,
    validator: ADAPTED_STATIC_VALIDATOR,
    decision: 'D-088',
    slug: artifact?.slug,
    version: artifact?.version,
    sourceSignature: artifact?.sourceSignature,
    artifactSha256: artifact?.artifactSha256,
    canonicalUrl: artifact?.canonicalUrl,
    displayKind: 'static',
    kind: 'adapted-original',
    originalComparison: 'not-verified',
    complete: false,
    rows: [],
  }
  let browser, stage, deadline
  try {
    must(typeof outputDirectory === 'string', 'ADAPTED_OUTPUT_REQUIRED')
    await mkdir(outputDirectory, { recursive: true })
    const verified = await auditAdaptedStaticArtifact(artifact)
    proof.validatorSourceSha256 = sha(await readFile(import.meta.filename))
    proof.semanticModules = await Promise.all(
      ['automatic-interaction-profiles.mjs', 'automatic-interaction-profiles-v2.mjs'].map(
        async (name) => ({ name, sha256: sha(await readFile(new URL(name, import.meta.url))) }),
      ),
    )
    proof.metadataSha256 = verified.metadataSha256
    proof.planSha256 = verified.planSha256
    proof.profile = {
      id: resolveAdaptedStaticProfile(artifact).id,
      sourceSignature: artifact.sourceSignature,
      canonicalUrl: artifact.canonicalUrl,
    }
    stage = await startServer(artifact, verified.buffers)
    stage.buffers = verified.buffers
    browser = await chromium.launch({ headless: true })
    deadline = setTimeout(() => {
      void browser?.close()
    }, 120000)
    deadline.unref()
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ])
      for (const restart of [1, 2])
        proof.rows.push(
          await observeRow(browser, artifact, stage, viewport, restart, outputDirectory),
        )
    await auditAdaptedStaticArtifact(artifact)
    proof.complete = true
    await assertAdaptedStaticProof(artifact, proof, { captureRoot: outputDirectory })
    const proofPath = path.join(outputDirectory, 'adapted-static-proof.json'),
      bytes = Buffer.from(JSON.stringify(proof, null, 2) + '\n')
    await writeFile(proofPath, bytes)
    return {
      status: 'passed',
      proof,
      proofPath,
      proofSha256: sha(bytes),
      thumbnailPath: proof.rows[0].captures[0].path,
    }
  } catch (error) {
    proof.failure = {
      code: error.code ?? 'ADAPTED_VALIDATION_FAILED',
      message: error.message,
      details: error.details,
    }
    if (outputDirectory)
      await writeFile(
        path.join(outputDirectory, 'adapted-static-held.json'),
        JSON.stringify(proof, null, 2) + '\n',
      )
    return { status: 'held', code: proof.failure.code, proof }
  } finally {
    clearTimeout(deadline)
    await browser?.close()
    await new Promise((resolve) => (stage ? stage.server.close(resolve) : resolve()))
  }
}
