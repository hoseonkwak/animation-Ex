import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { parse } from '@babel/parser'
import { repairOfflineControlsV3Html } from './offline-controls-v3.mjs'
import { offlineControlImage } from './offline-controls-v2.mjs'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

function containsJQueryReference(html) {
  let found = false
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = match[1],
      type = attrs.match(/\btype=["']([^"']+)["']/)?.[1]
    if (
      /\bsrc=/.test(attrs) ||
      (type && !['module', 'text/javascript', 'application/javascript'].includes(type))
    )
      continue
    const ast = parse(match[2], { sourceType: 'unambiguous' })
    function walk(node) {
      if (!node || typeof node !== 'object') return
      if (node.type === 'Identifier' && ['$', 'jQuery'].includes(node.name)) found = true
      for (const [key, value] of Object.entries(node)) {
        if (['loc', 'start', 'end', 'extra'].includes(key)) continue
        if (Array.isArray(value)) value.forEach(walk)
        else if (value && typeof value === 'object') walk(value)
      }
    }
    walk(ast)
  }
  return found
}

const linkSample =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#7253b9"/><path d="m21 42 22-22m-17 0h17v17" fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/></svg>',
  )
const foundationSymbols =
  '[class^="fi-"]{font-family:system-ui,sans-serif!important;font-style:normal}[class^="fi-"]:before{content:"◇"}.fi-list:before{content:"☰"}.fi-torso:before{content:"●"}.fi-social-facebook:before{content:"f"}.fi-paypal:before{content:"P"}.fi-link:before{content:"↗"}'

export function repairOfflineControlsV4Html(html, repair, prefix, files = []) {
  let source = html
  if (repair.removeUnusedJQuery) {
    if (containsJQueryReference(source)) throw Error('OFFLINE_V4_JQUERY_IS_REFERENCED')
    source = source.replace(
      /<script\b[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
      (tag, url) => (/jquery/i.test(url) ? '' : tag),
    )
  }
  const bindings = repair.dependencyBindings ?? [],
    bound = []
  for (const binding of bindings) {
    let matches = 0
    if (binding.mode === 'script')
      source = source.replace(
        /<script\b([^>]*?)src=["']([^"']+)["']([^>]*)>\s*<\/script>/gi,
        (tag, before, url, after) => {
          if (!binding.sourceUrls.includes(url)) return tag
          matches++
          return `<script${before}src="${prefix}${binding.runtimePath}"${after}></script>`
        },
      )
    else if (binding.mode === 'module-import')
      for (const url of binding.sourceUrls) {
        const before = source
        source = source
          .replaceAll("'" + url + "'", "'" + prefix + binding.runtimePath + "'")
          .replaceAll('"' + url + '"', '"' + prefix + binding.runtimePath + '"')
        if (source !== before) matches++
      }
    else throw Error('UNKNOWN_OFFLINE_V4_VENDOR_MODE')
    if (matches !== binding.expectedMatches)
      throw Error('OFFLINE_V4_DEPENDENCY_SOURCE_CHANGED:' + binding.package)
    bound.push({
      package: binding.package,
      version: binding.version,
      runtimePath: binding.runtimePath,
      licenseCode: binding.licenseCode,
      matches,
    })
  }
  const preservedImages = []
  source = source.replace(/<img\b[^>]*>/gi, (tag) => {
    const url = tag.match(/\bsrc=["']([^"']+)["']/)?.[1],
      local = url?.startsWith(prefix + '/') ? url.slice(prefix.length) : null
    if (!url || (!url.startsWith('data:') && (!local || !files.includes(local)))) return tag
    preservedImages.push(tag)
    return `<!--OFFLINE_V4_IMAGE_${preservedImages.length - 1}-->`
  })
  const repaired = repairOfflineControlsV3Html(source, repair, prefix, [
    ...files,
    ...bindings.map((binding) => binding.runtimePath),
  ])
  if (repaired.jqueryRequired) throw Error('OFFLINE_V4_UNBOUND_JQUERY')
  let output = repaired.html.replace(
    /<!--OFFLINE_V4_IMAGE_(\d+)-->/g,
    (_tag, index) => preservedImages[+index],
  )
  if (repair.foundationSymbols)
    output = output.replace(
      '</head>',
      `<style data-local-foundation-symbols>${foundationSymbols}</style></head>`,
    )
  if (repair.sampleProfileImage)
    output = output.replace(/<img\b[^>]*>/gi, (tag) =>
      /\bclass=["'][^"']*\buser-profile\b/.test(tag)
        ? tag.replace(/\bsrc=["'][^"']*["']/, `src="${offlineControlImage('avatar-profile')}"`)
        : tag,
    )
  if (repair.sampleAttributionIcon)
    output = output.replace(
      /(<a\b[^>]*\bclass=["'][^"']*\bdribbble\b[^"']*["'][^>]*>)([\s\S]*?)(<\/a>)/gi,
      (_tag, open, content, close) =>
        open + content.replace(/\bsrc=["'][^"']*["']/g, `src="${linkSample}"`) + close,
    )
  return {
    ...repaired,
    html: output,
    observations: {
      ...repaired.observations,
      localVendors: bound,
      unusedJQueryRemoved: !!repair.removeUnusedJQuery,
      foundationSymbols: !!repair.foundationSymbols,
      sampleProfileImage: !!repair.sampleProfileImage,
      sampleAttributionIcon: !!repair.sampleAttributionIcon,
      preservedDataOrLocalImages: preservedImages.length,
    },
  }
}

export async function prepareOfflineControlsV4({
  root,
  stage,
  plans,
  baseStage = path.join(root, '.wrangler/reconstructed-preview'),
  baseCatalog,
}) {
  const catalog = baseCatalog ?? JSON.parse(await readFile(path.join(baseStage, 'catalog.json')))
  const acquisition = JSON.parse(
    await readFile(path.resolve(root, '../../docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json')),
  )
  const output = {},
    moduleSha256 = digest(
      (await readFile(new URL(import.meta.url), 'utf8')).replaceAll('\r\n', '\n'),
    )
  for (const plan of plans.filter((item) => item.offlineControlsRepairV4)) {
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepairV4
    if (plan.sourceCanonicalUrl !== base?.canonicalUrl)
      throw Error('OFFLINE_V3_CANONICAL_SOURCE_CHANGED')
    const baseRepairSha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v2.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (baseRepairSha !== repair.frozenBaseRepairSha256)
      throw Error('OFFLINE_V3_BASE_REPAIR_CHANGED')
    const v3Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v3.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v3Sha !== repair.frozenV3RepairSha256) throw Error('OFFLINE_V4_V3_REPAIR_CHANGED')
    const source = acquisition.items.find(
      (item) => item.slug === plan.slug && item.status === 'acquired',
    )
    if (
      !source ||
      digest(JSON.stringify(source.files.map(({ path, sha256 }) => ({ path, sha256 })))) !==
        plan.sourceSignature
    )
      throw Error('OFFLINE_CONTROL_SOURCE_SIGNATURE_CHANGED')
    for (const file of source.files) {
      const bytes = await readFile(
        path.join(root, '.wrangler/self-hosted-raw-pilot', plan.slug, 'files', file.path),
      )
      if (digest(bytes) !== file.sha256) throw Error('OFFLINE_CONTROL_SOURCE_FILE_CHANGED')
    }
    if (
      !base ||
      plan.kind !== 'adapted-original' ||
      digest(JSON.stringify(base.hashes)) !== plan.baseArtifactSha256 ||
      base.version !== plan.baseVersion
    )
      throw Error('OFFLINE_CONTROL_BASE_CHANGED')
    if (repair.moduleSha256 !== moduleSha256) throw Error('OFFLINE_CONTROL_MODULE_CHANGED')
    const version = digest(JSON.stringify({ policy: 'offline-controls-v4', plan })).slice(0, 20),
      prefix = `/runtime/${plan.slug}/${version}`,
      previous = `/runtime/${plan.slug}/${base.version}`,
      target = path.join(stage, prefix),
      hashes = []
    const write = async (file, bytes) => {
      await mkdir(path.dirname(path.join(target, file)), { recursive: true })
      await writeFile(path.join(target, file), bytes)
      hashes.push({ path: file, sha256: digest(bytes), bytes: Buffer.byteLength(bytes) })
    }
    let observations
    for (const file of base.hashes) {
      const bytes = await readFile(path.join(baseStage, previous, file.path))
      if (digest(bytes) !== file.sha256) throw Error('OFFLINE_CONTROL_BASE_FILE_CHANGED')
      if (file.path === '/RECONSTRUCTION.json') continue
      let next = bytes
      if (/\.(?:html|css|js|txt)$/.test(file.path))
        next = Buffer.from(bytes.toString().replaceAll(previous, prefix))
      if (file.path === '/index.html') {
        const repaired = repairOfflineControlsV4Html(
          next.toString(),
          repair,
          prefix,
          repair.preserveResourcePaths ?? [],
        )
        next = Buffer.from(repaired.html)
        observations = repaired.observations
      }
      if (file.path === '/LICENSE.txt')
        next = Buffer.from(
          next.toString() +
            '\nOffline adaptation and independently authored replacement SVG/symbol contributions: Copyright (c) 2026 Kwak Motion Lab, MIT License. Original source attribution and original license terms above remain preserved. Local runtime dependency licenses are supplied alongside their vendored files. Original visual equivalence is not verified.\n',
        )
      await write(file.path, next)
    }
    for (const binding of repair.dependencyBindings ?? []) {
      if (
        !/^[a-z0-9.-]+$/.test(binding.directory) ||
        ['.', '..'].includes(binding.directory) ||
        !/^\/__offline_controls_v4__\/[a-z0-9.-]+\/[a-zA-Z0-9.-]+$/.test(binding.runtimePath) ||
        binding.runtimePath.split('/').includes('..') ||
        !binding.runtimePath.endsWith('/' + binding.filename)
      )
        throw Error('INVALID_OFFLINE_V4_VENDOR_PATH')
      const directory = path.join(root, 'content/reconstruction-dependencies', binding.directory),
        bytes = await readFile(path.join(directory, binding.filename)),
        license = await readFile(path.join(directory, 'LICENSE.txt'))
      if (digest(bytes) !== binding.sha256 || digest(license) !== binding.licenseSha256)
        throw Error('OFFLINE_V4_VENDOR_BYTES_CHANGED')
      await write(binding.runtimePath, bytes)
      await write(
        binding.runtimePath.slice(0, binding.runtimePath.lastIndexOf('/')) + '/LICENSE.txt',
        license,
      )
    }
    await write(
      '/RECONSTRUCTION.json',
      JSON.stringify(
        {
          decision: 'D-080',
          kind: plan.kind,
          referenceStatus: plan.referenceStatus,
          sourceCanonicalUrl: base.canonicalUrl,
          sourceSignature: plan.sourceSignature,
          plan,
          observations,
          externalExecutionDependencies: false,
        },
        null,
        2,
      ) + '\n',
    )
    output[plan.slug] = {
      ...base,
      reconstruction: plan,
      version,
      hashes,
      files: hashes.map((file) => file.path),
      origins: [],
      referenceUnavailable: 'RECONSTRUCTED_NOT_ORIGINAL_COMPARISON',
      provenance: { ...base.provenance, reconstruction: plan },
    }
  }
  return output
}
