import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { atomicJson } from './atomic-json.mjs'
import { extractEmbeddedFonts } from './snapshot-assets.mjs'
import { rawDirectory, evidenceRoot } from './self-hosted-paths.mjs'

const definitions = [
  {
    name: 'lil-gui',
    source: 'https://cdn.jsdelivr.net/npm/lil-gui@0.20.0/dist/lil-gui.esm.min.js',
    license: 'LICENSE.md',
  },
  { name: 'phosphor-icons', source: 'https://unpkg.com/phosphor-icons', license: 'LICENSE' },
]
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
export function vendorIdentity(name, value) {
  const url = new URL(value)
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error('INVALID_VENDOR_URL')
  const prefix =
    url.hostname === 'cdn.jsdelivr.net' ? '/npm/' : url.hostname === 'unpkg.com' ? '/' : null
  if (!prefix || !definitions.some((definition) => definition.name === name))
    throw new Error('INVALID_VENDOR_HOST')
  const escaped = name
  const match = url.pathname.match(
    new RegExp(
      '^' + prefix + escaped + '@([0-9]+[.][0-9]+[.][0-9]+)/(?:dist|src)/[A-Za-z0-9.-]+[.]js$',
    ),
  )
  if (!match) throw new Error('UNPINNED_VENDOR_SCRIPT')
  return { name, version: match[1], root: url.origin + prefix + name + '@' + match[1] + '/' }
}

export function validateFontVendorAssets(assets) {
  if (!Array.isArray(assets) || !assets.some((asset) => asset.kind === 'font-vendor-script'))
    throw new Error('VENDOR_SCRIPT_REQUIRED')
  for (const asset of assets) {
    const extensions = {
      'font-vendor-script': ['/__font_vendors__/', '.js'],
      'font-vendor-stylesheet': ['/__font_vendors__/', '.css'],
      'font-vendor-metadata': ['/__font_vendors__/', '.json'],
      'font-vendor-license': ['/__font_vendor_licenses__/', '.txt'],
    }
    const parts = extensions[asset.kind]
    if (
      !parts ||
      !/^[a-f0-9]{64}$/.test(asset.sha256) ||
      asset.path !== parts[0] + asset.sha256 + parts[1]
    )
      throw new Error('INVALID_VENDOR_ASSET_PATH')
    const vendor = asset.vendor
    const definition = definitions.find((entry) => entry.name === vendor?.name)
    if (!definition || vendor.licenseCode !== 'MIT') throw new Error('INVALID_VENDOR_LICENSE')
    const script = assets.find(
      (entry) =>
        entry.kind === 'font-vendor-script' &&
        entry.vendor.name === vendor.name &&
        entry.vendor.version === vendor.version,
    )
    if (!script || script.sourceUrl !== definition.source) throw new Error('INVALID_VENDOR_SOURCE')
    const identity = vendorIdentity(vendor.name, script.resolutionUrl)
    if (vendor.root !== identity.root || vendor.version !== identity.version)
      throw new Error('VENDOR_IDENTITY_MISMATCH')
    if (
      asset.kind === 'font-vendor-stylesheet' &&
      asset.sourceUrl !== identity.root + 'src/css/icons.css'
    )
      throw new Error('INVALID_VENDOR_STYLESHEET')
    const license = assets.find(
      (entry) => entry.path === vendor.licensePath && entry.kind === 'font-vendor-license',
    )
    const metadata = assets.find(
      (entry) =>
        entry.kind === 'font-vendor-metadata' &&
        entry.vendor.name === vendor.name &&
        entry.vendor.version === vendor.version,
    )
    if (
      !license ||
      !metadata ||
      license.sourceUrl !== identity.root + definition.license ||
      metadata.sourceUrl !== identity.root + 'package.json'
    )
      throw new Error('VENDOR_LICENSE_EVIDENCE_REQUIRED')
  }
}

async function capture() {
  const acquisition = JSON.parse(
    await readFile(path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_ACQUISITION.json'), 'utf8'),
  )
  const triage = JSON.parse(
    await readFile(path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_REPAIR_TRIAGE.json'), 'utf8'),
  )
  const output = path.join(evidenceRoot, 'SELF_HOSTED_FONT_VENDOR_REPAIRS.json')
  let plan = { schemaVersion: 1, items: [] }
  try {
    plan = JSON.parse(await readFile(output, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const resourceCache = new Map()
  let nextRequest = 0
  const stopped = new Set()
  async function get(value) {
    if (resourceCache.has(value)) return resourceCache.get(value)
    let url = new URL(value)
    for (let hop = 0; hop < 5; hop++) {
      if (
        !['cdn.jsdelivr.net', 'unpkg.com'].includes(url.hostname) ||
        url.protocol !== 'https:' ||
        url.port ||
        url.username ||
        url.password
      )
        throw new Error('INVALID_VENDOR_REDIRECT')
      if (stopped.has(url.origin)) throw new Error('VENDOR_ACCESS_STOPPED')
      const wait = Math.max(0, nextRequest - Date.now())
      await new Promise((resolve) => setTimeout(resolve, wait))
      nextRequest = Date.now() + 550
      const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) })
      if ([403, 429].includes(response.status)) {
        stopped.add(url.origin)
        throw new Error('VENDOR_ACCESS_STOPPED_' + response.status)
      }
      if ([301, 302, 303, 307, 308].includes(response.status) && response.headers.has('location')) {
        url = new URL(response.headers.get('location'), url)
        continue
      }
      if (!response.ok) throw new Error('VENDOR_HTTP_' + response.status)
      const bytes = Buffer.from(await response.arrayBuffer())
      if (bytes.length > 5_000_000) throw new Error('VENDOR_BYTE_LIMIT')
      const resource = { url: url.href, bytes, type: response.headers.get('content-type') ?? '' }
      resourceCache.set(value, resource)
      return resource
    }
    throw new Error('VENDOR_REDIRECT_LIMIT')
  }
  for (const target of triage.items.filter((item) =>
    item.localErrors.some((error) => error.startsWith("Loading the font 'data:")),
  )) {
    const item = acquisition.items.find((item) => item.slug === target.slug)
    if (!item || item.status !== 'acquired') continue
    const sourceSignature = hash(
      JSON.stringify(item.files.map(({ path, sha256 }) => ({ path, sha256 }))),
    )
    const previous = plan.items.find(
      (entry) =>
        entry.slug === item.slug &&
        entry.sourceSignature === sourceSignature &&
        entry.status === 'acquired',
    )
    if (previous) {
      for (const asset of previous.assets)
        if (
          hash(await readFile(path.join(rawDirectory, item.slug, 'files', asset.path))) !==
          asset.sha256
        )
          throw new Error('VENDOR_CACHE_HASH_MISMATCH')
      continue
    }
    const text = (
      await Promise.all(
        item.files
          .filter((file) => /\.(html|css|m?js)$/.test(file.path))
          .map((file) => readFile(path.join(rawDirectory, item.slug, 'files', file.path), 'utf8')),
      )
    ).join('\n')
    const matching = definitions.filter((definition) => text.includes(definition.source))
    if (!matching.length) continue
    const record = {
      slug: item.slug,
      sourceSignature,
      status: 'pending',
      attempts: [],
      assets: [],
      checkedAt: new Date().toISOString(),
    }
    plan.items = plan.items.filter((entry) => entry.slug !== item.slug)
    plan.items.push(record)
    try {
      for (const definition of matching) {
        const script = await get(definition.source)
        record.attempts.push({
          sourceUrl: definition.source,
          resolutionUrl: script.url,
          sha256: hash(script.bytes),
          bytes: script.bytes.length,
          contentType: script.type,
        })
        const capturedPath = path.join(
          rawDirectory,
          item.slug,
          'font-vendor-captures',
          hash(script.bytes) + '.js',
        )
        await mkdir(path.dirname(capturedPath), { recursive: true })
        await writeFile(capturedPath, script.bytes)
        const identity = vendorIdentity(definition.name, script.url)
        if (!/(javascript|ecmascript)/.test(script.type))
          throw new Error('VENDOR_SCRIPT_MIME_MISMATCH')
        let stylesheet = null
        const stylesheetUrl = identity.root + 'src/css/icons.css'
        if (
          identity.name === 'phosphor-icons' &&
          script.bytes.toString('utf8').includes(stylesheetUrl)
        ) {
          stylesheet = await get(stylesheetUrl)
          if (stylesheet.url !== stylesheetUrl || !stylesheet.type.includes('text/css'))
            throw new Error('VENDOR_STYLESHEET_MISMATCH')
        }
        if (
          !extractEmbeddedFonts(script.bytes.toString('utf8')).files.length &&
          (!stylesheet || !extractEmbeddedFonts(stylesheet.bytes.toString('utf8')).files.length)
        )
          throw new Error('VENDOR_EMBEDDED_FONT_REQUIRED')
        const metadata = await get(identity.root + 'package.json')
        const parsed = JSON.parse(metadata.bytes.toString('utf8'))
        if (
          parsed.name !== identity.name ||
          parsed.version !== identity.version ||
          parsed.license !== 'MIT'
        )
          throw new Error('VENDOR_LICENSE_METADATA_MISMATCH')
        const license = await get(identity.root + definition.license)
        if (
          !license.bytes.toString('utf8').includes('Permission is hereby granted') ||
          !license.bytes.toString('utf8').includes('THE SOFTWARE IS PROVIDED')
        )
          throw new Error('VENDOR_LICENSE_TEXT_REQUIRED')
        const licensePath = '/__font_vendor_licenses__/' + hash(license.bytes) + '.txt'
        for (const [resource, extension, kind] of [
          [script, '.js', 'font-vendor-script'],
          ...(stylesheet ? [[stylesheet, '.css', 'font-vendor-stylesheet']] : []),
          [metadata, '.json', 'font-vendor-metadata'],
          [license, '.txt', 'font-vendor-license'],
        ]) {
          const filePath =
            kind === 'font-vendor-license'
              ? licensePath
              : '/__font_vendors__/' + hash(resource.bytes) + extension
          const file = path.join(rawDirectory, item.slug, 'files', filePath)
          await mkdir(path.dirname(file), { recursive: true })
          await writeFile(file, resource.bytes)
          record.assets.push({
            sourceUrl: kind === 'font-vendor-script' ? definition.source : resource.url,
            path: filePath,
            sha256: hash(resource.bytes),
            bytes: resource.bytes.length,
            kind,
            resolutionUrl: resource.url,
            vendor: { ...identity, licenseCode: 'MIT', licensePath },
          })
        }
      }
      validateFontVendorAssets(record.assets)
      record.status = 'acquired'
    } catch (error) {
      record.status = 'failed'
      record.failureCode = error.message
    }
    plan.checkedAt = new Date().toISOString()
    await atomicJson(output, plan)
    console.log(record.slug, record.status, record.failureCode ?? record.assets.length)
    if (stopped.size) throw new Error('VENDOR_CAPTURE_STOPPED')
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.argv[2] !== 'capture') throw new Error('Use capture after ingestion fixtures pass')
  await capture()
}
