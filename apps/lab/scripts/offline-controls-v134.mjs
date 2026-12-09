import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { repairOfflineControlsV15Html } from './offline-controls-v15.mjs'
import { readExistingVisualGsapVendor } from './repair-existing-visuals-frozen-v1.mjs'
const digest = (b) => createHash('sha256').update(b).digest('hex')

export function validateEmbeddedFontOmissionsV134(base, bindings = []) {
  const seen = new Set()
  for (const binding of bindings) {
    if (
      !/^\/__embedded_fonts__\/[a-f0-9]{64}\.(?:ttf|otf|woff|woff2)$/.test(binding.path) ||
      !/^[a-f0-9]{64}$/.test(binding.sha256) ||
      seen.has(binding.path) ||
      binding.replacementBasis !== 'own-native-arrows-system-font'
    )
      throw Error('OFFLINE_V134_FONT_OMISSION_BINDING_INVALID')
    if (!base.hashes.some((file) => file.path === binding.path && file.sha256 === binding.sha256))
      throw Error('OFFLINE_V134_FONT_OMISSION_SOURCE_CHANGED')
    seen.add(binding.path)
  }
  return bindings.map(({ path, sha256, replacementBasis }) => ({ path, sha256, replacementBasis }))
}

export function validateRemovedOriginalAssetsV134(base, bindings = []) {
  const seen = new Set()
  for (const item of bindings) {
    if (
      !/^\/(?:__codepen_assets__|__dynamic_assets__)\/[a-zA-Z0-9._-]+\.js$/.test(item.path) ||
      !/^[a-f0-9]{64}$/.test(item.sha256) ||
      seen.has(item.path)
    )
      throw Error('OFFLINE_V134_REMOVAL_BINDING_INVALID')
    if (!base.hashes.some((f) => f.path === item.path && f.sha256 === item.sha256))
      throw Error('OFFLINE_V134_REMOVAL_SOURCE_CHANGED')
    seen.add(item.path)
  }
  return bindings.map(({ path, sha256 }) => ({ path, sha256 }))
}
export function repairOfflineControlsV134Html(html, repair, prefix, files = []) {
  for (const item of repair.exactMarkupRepairs ?? []) {
    const before = item.before.replaceAll('{RUNTIME_PREFIX}', prefix),
      after = item.after.replaceAll('{RUNTIME_PREFIX}', prefix)
    if (html.split(before).length - 1 !== item.expectedMatches)
      throw Error('OFFLINE_V134_MARKUP_CHANGED')
    html = html.split(before).join(after)
  }
  let matched = 0
  const source = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, code) => {
    if (digest(code) !== repair.originalControllerSha256) return tag
    matched++
    for (const item of repair.exactControllerRepairs) {
      if (code.split(item.before).length - 1 !== item.expectedMatches)
        throw Error('OFFLINE_V134_REPAIR_SOURCE_CHANGED')
      code = code.split(item.before).join(item.after)
    }
    return '<script' + attrs + '>' + code + '</script>'
  })
  if (matched !== 1) throw Error('OFFLINE_V134_CONTROLLER_CHANGED')
  return repairOfflineControlsV15Html(source, repair, prefix, files)
}
export async function prepareOfflineControlsV134({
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
  for (const plan of plans.filter((item) => item.offlineControlsRepairV134)) {
    const v15Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v15.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v15Sha !== plan.offlineControlsRepairV134.frozenV15RepairSha256)
      throw Error('OFFLINE_V134_V15_REPAIR_CHANGED')
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepairV134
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
    if (v3Sha !== repair.frozenV3RepairSha256) throw Error('OFFLINE_V134_V3_REPAIR_CHANGED')
    const v4Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v4.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v4Sha !== repair.frozenV4RepairSha256) throw Error('OFFLINE_V134_V4_REPAIR_CHANGED')
    const v6Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v6.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v6Sha !== repair.frozenV6RepairSha256) throw Error('OFFLINE_V134_V6_REPAIR_CHANGED')
    const v7Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v7.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v7Sha !== repair.frozenV7RepairSha256) throw Error('OFFLINE_V134_V7_REPAIR_CHANGED')
    const gsapHelperSha = digest(
      (
        await readFile(path.join(root, 'scripts/repair-existing-visuals-frozen-v1.mjs'), 'utf8')
      ).replaceAll('\r\n', '\n'),
    )
    if (gsapHelperSha !== repair.frozenGsapHelperSha256)
      throw Error('OFFLINE_V134_GSAP_HELPER_CHANGED')
    const v8Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v8.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v8Sha !== repair.frozenV8RepairSha256) throw Error('OFFLINE_V134_V8_REPAIR_CHANGED')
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
    if (
      digest(
        (await readFile(path.join(root, 'scripts/offline-controls-v65.mjs'), 'utf8')).replaceAll(
          '\r\n',
          '\n',
        ),
      ) !== repair.frozenV65PackagerSha256
    )
      throw Error('OFFLINE_V134_FROZEN_V65_CHANGED')
    if (repair.moduleSha256 !== moduleSha256) throw Error('OFFLINE_CONTROL_MODULE_CHANGED')
    const version = digest(JSON.stringify({ policy: 'offline-controls-v134', plan })).slice(0, 20),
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
    const removedOriginalAssets = validateRemovedOriginalAssetsV134(
        base,
        repair.removedOriginalAssets,
      ),
      omittedFonts = validateEmbeddedFontOmissionsV134(base, repair.embeddedFontOmissions),
      removedPaths = new Set([...removedOriginalAssets, ...omittedFonts].map((x) => x.path))
    let observations
    for (const file of base.hashes) {
      const bytes = await readFile(path.join(baseStage, previous, file.path))
      if (digest(bytes) !== file.sha256) throw Error('OFFLINE_CONTROL_BASE_FILE_CHANGED')
      if (
        file.path === '/RECONSTRUCTION.json' ||
        removedPaths.has(file.path) ||
        repair.gsapVendor?.managedAssetPaths.includes(file.path) ||
        (repair.sampleVisualImages ?? []).some((image) => image.assetPaths?.includes(file.path))
      )
        continue
      let next = bytes
      if (/\.(?:html|css|js|txt)$/.test(file.path))
        next = Buffer.from(bytes.toString().replaceAll(previous, prefix))
      if (file.path === '/index.html') {
        const repaired = repairOfflineControlsV134Html(next.toString(), repair, prefix, [
          ...(repair.preserveResourcePaths ?? []),
          ...gsapFiles.map((file) => file.path),
        ])
        next = Buffer.from(repaired.html)
        observations = {
          ...repaired.observations,
          originalAssetsWhollyExcluded: removedOriginalAssets,
          embeddedFontsWhollyExcluded: omittedFonts,
        }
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
        throw Error('INVALID_OFFLINE_V134_VENDOR_PATH')
      const directory = path.join(root, 'content/reconstruction-dependencies', binding.directory),
        bytes = await readFile(path.join(directory, binding.filename)),
        license = await readFile(path.join(directory, 'LICENSE.txt'))
      if (digest(bytes) !== binding.sha256 || digest(license) !== binding.licenseSha256)
        throw Error('OFFLINE_V134_VENDOR_BYTES_CHANGED')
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
