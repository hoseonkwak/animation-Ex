import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { repairOfflineControlsV15Html } from './offline-controls-v15.mjs'
import { readExistingVisualGsapVendor } from './repair-existing-visuals-frozen-v1.mjs'
const digest = (b) => createHash('sha256').update(b).digest('hex')
/* global document,CSS */
function nativePatternControls() {
  const all = (s) => Array.from(document.querySelectorAll(s)),
    one = (s) => document.querySelector(s)
  const range = (selector, fn) => {
    one(selector).addEventListener('input', (e) => fn(+e.target.value))
  }
  range('.polkadots-spacing', (v) => {
    one('#pattern').setAttribute('width', v)
    one('#pattern').setAttribute('height', v)
    all('circle.shape1').forEach((c, i) => {
      c.setAttribute('cx', i % 2 ? v : 0)
      c.setAttribute('cy', i >= 2 ? v : 0)
    })
    one('circle.shape2').setAttribute('cx', v / 2)
    one('circle.shape2').setAttribute('cy', v / 2)
  })
  range('.polkadots-radius', (v) => {
    all('circle.shape1').forEach((e) => e.setAttribute('r', v / 2))
    one('circle.shape2').setAttribute('r', v / 6)
  })
  range('.polkadots-stroke-width', (v) => {
    all('circle.shape1').forEach((e) => e.setAttribute('stroke-width', v))
    one('circle.shape2').setAttribute('stroke-width', v / 8)
  })
  for (const [input, selector, attr] of [
    ['.bg-color', '.bg', 'fill'],
    ['.fill1-color', '.fill1', 'fill'],
    ['.stroke1-color', '.stroke1', 'stroke'],
  ]) {
    const el = one(input)
    el.value = one(selector).getAttribute(attr)
    el.setAttribute('aria-label', input.slice(1) + ' CSS color (rgba allowed)')
    el.addEventListener('input', () => {
      const valid = CSS.supports('color', el.value)
      el.setAttribute('aria-invalid', String(!valid))
      if (valid) all(selector).forEach((e) => e.setAttribute(attr, el.value))
    })
  }
}
export function repairOfflineControlsV18Html(html, repair, prefix, files = []) {
  let source = html
  for (const binding of repair.removedExternalScripts ?? []) {
    let count = 0
    source = source.replace(
      /<script\b[^>]*src=["']([^"']+)["'][^>]*>[\s\S]*?<\/script>/gi,
      (tag, url) => {
        if (url !== binding.url) return tag
        count++
        return ''
      },
    )
    if (count !== binding.expectedMatches) throw Error('OFFLINE_V18_EXTERNAL_SCRIPT_CHANGED')
  }
  if (repair.originalControllerSha256) {
    let matched = 0
    source = source.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, _attrs, code) => {
      if (digest(code) !== repair.originalControllerSha256) return tag
      matched++
      return ''
    })
    if (matched !== 1) throw Error('OFFLINE_V18_CONTROLLER_CHANGED')
  }
  if (repair.correctDuplicateActiveSlide) {
    let count = 0
    source = source.replace(/class="slide active"/g, (tag) =>
      ++count === 1 ? tag : 'class="slide"',
    )
    if (count !== 2) throw Error('OFFLINE_V18_DUPLICATE_ACTIVE_CHANGED')
  }
  const result = repairOfflineControlsV15Html(source, repair, prefix, files)
  if (repair.nativePatternControls)
    result.html = result.html.replace(
      '</body>',
      '<script>(' +
        nativePatternControls.toString().replaceAll('\r\n', '\n') +
        ')()</script></body>',
    )
  return result
}
export async function prepareOfflineControlsV18({
  root,
  stage,
  plans,
  baseStage = path.join(root, '.wrangler/internal-preview-catalog'),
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
  for (const plan of plans.filter((item) => item.offlineControlsRepairV18)) {
    const v15Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v15.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v15Sha !== plan.offlineControlsRepairV18.frozenV15RepairSha256)
      throw Error('OFFLINE_V18_V15_REPAIR_CHANGED')
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepairV18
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
    if (v3Sha !== repair.frozenV3RepairSha256) throw Error('OFFLINE_V18_V3_REPAIR_CHANGED')
    const v4Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v4.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v4Sha !== repair.frozenV4RepairSha256) throw Error('OFFLINE_V18_V4_REPAIR_CHANGED')
    const v6Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v6.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v6Sha !== repair.frozenV6RepairSha256) throw Error('OFFLINE_V18_V6_REPAIR_CHANGED')
    const v7Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v7.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v7Sha !== repair.frozenV7RepairSha256) throw Error('OFFLINE_V18_V7_REPAIR_CHANGED')
    const gsapHelperSha = digest(
      (
        await readFile(path.join(root, 'scripts/repair-existing-visuals-frozen-v1.mjs'), 'utf8')
      ).replaceAll('\r\n', '\n'),
    )
    if (gsapHelperSha !== repair.frozenGsapHelperSha256)
      throw Error('OFFLINE_V18_GSAP_HELPER_CHANGED')
    const v8Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v8.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v8Sha !== repair.frozenV8RepairSha256) throw Error('OFFLINE_V18_V8_REPAIR_CHANGED')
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
    const version = digest(JSON.stringify({ policy: 'offline-controls-v18', plan })).slice(0, 20),
      prefix = `/runtime/${plan.slug}/${version}`,
      previous = `/runtime/${plan.slug}/${base.version}`,
      target = path.join(stage, prefix),
      hashes = []
    const write = async (file, bytes) => {
      await mkdir(path.dirname(path.join(target, file)), { recursive: true })
      await writeFile(path.join(target, file), bytes)
      hashes.push({ path: file, sha256: digest(bytes), bytes: Buffer.byteLength(bytes) })
    }
    const gsapFiles = repair.gsapVendor
      ? await readExistingVisualGsapVendor(root, repair.gsapVendor)
      : []
    let observations
    for (const file of base.hashes) {
      const bytes = await readFile(path.join(baseStage, previous, file.path))
      if (digest(bytes) !== file.sha256) throw Error('OFFLINE_CONTROL_BASE_FILE_CHANGED')
      if (
        file.path === '/RECONSTRUCTION.json' ||
        repair.gsapVendor?.managedAssetPaths.includes(file.path) ||
        (repair.sampleVisualImages ?? []).some((image) => image.assetPaths?.includes(file.path))
      )
        continue
      let next = bytes
      if (/\.(?:html|css|js|txt)$/.test(file.path))
        next = Buffer.from(bytes.toString().replaceAll(previous, prefix))
      if (file.path === '/index.html') {
        const repaired = repairOfflineControlsV18Html(next.toString(), repair, prefix, [
          ...(repair.preserveResourcePaths ?? []),
          ...gsapFiles.map((file) => file.path),
        ])
        next = Buffer.from(repaired.html)
        observations = repaired.observations
      }
      if (file.path === '/LICENSE.txt')
        next = Buffer.from(
          next.toString() +
            '\nOffline adaptation and independently authored replacement SVG/symbol contributions: Copyright (c) 2026 Kwak Motion Lab, MIT License. Original source attribution and original license terms above remain preserved. Local runtime dependency licenses are supplied alongside their vendored files. Original visual equivalence is not verified. GSAP, when present, uses its preserved official Standard no-charge license notice and original file headers in /__gsap_vendor__/LICENSE-NOTICE.txt.\n',
        )
      await write(file.path, next)
    }
    for (const file of gsapFiles) await write(file.path, file.bytes)
    for (const binding of repair.dependencyBindings ?? []) {
      if (
        !/^[a-z0-9.-]+$/.test(binding.directory) ||
        ['.', '..'].includes(binding.directory) ||
        !/^\/__offline_controls_v4__\/[a-z0-9.-]+\/[a-zA-Z0-9.-]+$/.test(binding.runtimePath) ||
        binding.runtimePath.split('/').includes('..') ||
        !binding.runtimePath.endsWith('/' + binding.filename)
      )
        throw Error('INVALID_OFFLINE_V18_VENDOR_PATH')
      const directory = path.join(root, 'content/reconstruction-dependencies', binding.directory),
        bytes = await readFile(path.join(directory, binding.filename)),
        license = await readFile(path.join(directory, 'LICENSE.txt'))
      if (digest(bytes) !== binding.sha256 || digest(license) !== binding.licenseSha256)
        throw Error('OFFLINE_V18_VENDOR_BYTES_CHANGED')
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
