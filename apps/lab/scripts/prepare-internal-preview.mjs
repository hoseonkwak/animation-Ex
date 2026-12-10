import {
  restrictedSources,
  restrictedSourceFor,
  assertRestrictedSourcePlan,
  assertRestrictedRuntime,
} from './source-restriction-guards.mjs'
import { prepareOfflineControlsV134 } from './offline-controls-v134.mjs'
import { prepareAdditionalGsapVisuals } from './additional-gsap-visuals-v1.mjs'
import { prepareTvGlitchV60 } from './repair-tv-glitch-v60.mjs'
import { prepareRetroVisualsV59 } from './repair-retro-visuals-v59.mjs'
import { prepareOfflineControlsV94 } from './offline-controls-v94.mjs'
import { assertHumanPortraitBindings } from './validate-authored-human-portraits-v26.mjs'
import { assertReconstructionPlanInputs } from './reconstruction-plan-contracts.mjs'
import { prepareOfflineControlsV65 } from './offline-controls-v65.mjs'
import { prepareOfflineControlsV60 } from './offline-controls-v60.mjs'
import { prepareOfflineControlsV55 } from './offline-controls-v55.mjs'
import { reconstructionOrigins } from './reconstruction-network-policy.mjs'
import { prepareOfflineControlsV45 } from './offline-controls-v45.mjs'
import { prepareOfflineControlsV46 } from './offline-controls-v46.mjs'
import { prepareOfflineControlsV38 } from './offline-controls-v38.mjs'
import { prepareOfflineControlsV37 } from './offline-controls-v37.mjs'
import { prepareOfflineControlsV35 } from './offline-controls-v35.mjs'
import { prepareOfflineControlsV34 } from './offline-controls-v34.mjs'
import { prepareOfflineControlsV32 } from './offline-controls-v32.mjs'
import { prepareOfflineControlsV30 } from './offline-controls-v30.mjs'
import { prepareOfflineControlsV29 } from './offline-controls-v29.mjs'
import { prepareOfflineControlsV25 } from './offline-controls-v25.mjs'
import { prepareOfflineControlsV23 } from './offline-controls-v23.mjs'
import { prepareOfflineControlsV18 } from './offline-controls-v18.mjs'
import { prepareOfflineControlsV15 } from './offline-controls-v15.mjs'
import { prepareOfflineControlsV13 } from './offline-controls-v13.mjs'
import { detectRuntimeEntryDocument } from '../src/shared/internalPreviewDocument.ts'
import { prepareOfflineControlsV11 } from './offline-controls-v11.mjs'
import { prepareOfflineControlsV8 } from './offline-controls-v8.mjs'
import { prepareOfflineControlsV9 } from './offline-controls-v9.mjs'
import { prepareOfflineControlsV7 } from './offline-controls-v7.mjs'
import { prepareOfflineControlsV6 } from './offline-controls-v6.mjs'
import { prepareOfflineControlsV5 } from './offline-controls-v5.mjs'
import { prepareExistingVisualVariableFontV14 } from './repair-visual-variable-font-v14.mjs'
import { prepareLocalExistingVisualsV3 } from './repair-existing-visuals-local-v3.mjs'
import { prepareOfflineControlsV4 } from './offline-controls-v4.mjs'
import { packageResponsiveV3Prototypes } from './package-responsive-v3.mjs'
import { prepareOfflineControlsV3 } from './offline-controls-v3.mjs'
import { prepareOfflineControlsV21 } from './offline-controls-v21.mjs'
import { prepareExistingVisualRepairs as prepareVue2SourceRepairs } from './repair-vue2-source-frozen-v1.mjs'
import { prepareLocalExistingVisuals } from './repair-existing-visuals-local-v2.mjs'
import { prepareGsapExtraVendor, rewriteGsapExtraVendor } from './gsap-extra-vendor.mjs'
import { prepareOfflineControlsV2 } from './offline-controls-v2.mjs'
import { readFile, writeFile, mkdir, copyFile, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import path from 'node:path'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
import {
  prepareGsapReconstructionSounds,
  rewriteGsapReconstructionSounds,
} from './gsap-reconstruction-sounds.mjs'
import { prepareGsapLocalStyles, rewriteGsapLocalStyles } from './gsap-local-styles.mjs'
import { prepareExistingVisualRepairs } from './repair-existing-visuals-frozen-v1.mjs'
import { repairExistingControlsSource } from './existing-controls-repairs.mjs'
import { repairReconstructionCode } from './reconstruction-code-repairs.mjs'
import {
  prepareGsapStandardVendor,
  rewriteGsapStandardReferences,
} from './gsap-standard-vendor.mjs'
import { injectReconstructionLayout } from './reconstruction-layout.mjs'
import { prepareAuthoredReconstructions } from './prepare-authored-reconstructions.mjs'
import {
  prepareLegacy74Controls,
  mergeLegacy74FeatureProofs,
} from './prepare-legacy74-controls.mjs'
import { prepareLegacy74Stars, mergeLegacy74StarsFeatureProofs } from './prepare-legacy74-stars.mjs'
import {
  prepareLegacy74ControlsV2,
  mergeLegacy74SecondFeatureProofs,
} from './prepare-legacy74-controls-v2.mjs'
import {
  prepareLegacy74ControlsV3,
  mergeLegacy74ThirdFeatureProofs,
} from './prepare-legacy74-controls-v3.mjs'
import {
  prepareLegacy74ControlsV4,
  mergeLegacy74FourthFeatureProofs,
} from './prepare-legacy74-controls-v4.mjs'
import {
  prepareLegacy74ControlsV5,
  mergeLegacy74FifthFeatureProofs,
} from './prepare-legacy74-controls-v5.mjs'
import {
  prepareLegacy74ControlsV6,
  mergeLegacy74SixthFeatureProofs,
} from './prepare-legacy74-controls-v6.mjs'
import {
  prepareLegacy74ControlsV7,
  mergeLegacy74SeventhFeatureProofs,
} from './prepare-legacy74-controls-v7.mjs'
import {
  prepareLegacy74ControlsV9,
  mergeLegacy74NinthFeatureProofs,
} from './prepare-legacy74-controls-v9.mjs'
import {
  prepareLegacy74ControlsV8,
  mergeLegacy74EighthFeatureProofs,
} from './prepare-legacy74-controls-v8.mjs'
import {
  prepareLegacy74ControlsV10,
  mergeLegacy74TenthFeatureProofs,
} from './prepare-legacy74-controls-v10.mjs'
import { prepareIndependentAuthoredReconstructionsV2 } from './prepare-independent-authored-v2.mjs'
import { reconstructionImage, rewriteReconstructionImages } from './reconstruction-images.mjs'
import { assertDeployableFiles, assertReconstructionMetadata } from './deployable-assets.mjs'
import { atomicJson } from './atomic-json.mjs'
import { validateFontVendorAssets } from './capture-font-vendors.mjs'
import {
  dynamicAssetPath,
  rewriteSnapshotAssets,
  resolveStylesheetUrls,
  upgradeResourceTransport,
  extractEmbeddedFonts,
  containMobileLayout,
} from './snapshot-assets.mjs'
import {
  manifestPath,
  releaseReportPath,
  rawDirectory as cache,
  stageDirectory as stage,
  fullCatalog,
  reconstructionMode,
} from './self-hosted-paths.mjs'

const root = path.resolve(import.meta.dirname, '..')
const outputCatalog = reconstructionMode
  ? 'server/reconstructedPreviewCatalog.json'
  : 'server/internalPreviewCatalog.json'
if (reconstructionMode && process.argv[2] === 'publish' && !fullCatalog)
  throw new Error('RECONSTRUCTION_PUBLISH_REQUIRES_ALL_SCOPE_USE_CATALOG_LAUNCHER')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const policyVersion = 'opaque-snapshot-v1'
let fontVendorRepairs = []
if (fullCatalog) {
  try {
    fontVendorRepairs = JSON.parse(
      await readFile(
        path.join(root, '../../docs/evidence/SELF_HOSTED_FONT_VENDOR_REPAIRS.json'),
        'utf8',
      ),
    ).items
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}
let responsiveRepairs = []
if (fullCatalog) {
  try {
    responsiveRepairs = JSON.parse(
      await readFile(
        path.join(root, '../../docs/evidence/SELF_HOSTED_RESPONSIVE_REPAIRS.json'),
        'utf8',
      ),
    ).items
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}
const reconstructions = reconstructionMode
  ? JSON.parse(
      await readFile(
        path.join(root, '../../docs/evidence/SELF_HOSTED_RECONSTRUCTION_PLAN.json'),
        'utf8',
      ),
    ).items
  : []
assertReconstructionPlanInputs(reconstructions)
for (const plan of reconstructions) assertRestrictedSourcePlan(plan)
const layoutModuleHash = reconstructionMode
  ? hash(
      (await readFile(path.join(root, 'scripts/reconstruction-layout.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
  : null
const candidates = {}
const writeImmutable = async (file, bytes) => {
  try {
    if (hash(await readFile(file)) === hash(bytes)) return
  } catch {
    /* New version. */
  }
  await writeFile(file, bytes)
}
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
}
const license = (item) =>
  `MIT License\n\nCopyright (c) ${item.source.creatorName}\nOriginal: ${item.source.canonicalUrl}\nPublic Pen license: https://blog.codepen.io/documentation/licensing/\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n`

for (const item of manifest.items.filter(
  (record) => record.status === 'acquired' && record.source.licenseCode === 'MIT',
)) {
  if (restrictedSourceFor(item)) continue
  const sourceSignature = hash(
    JSON.stringify(item.files.map(({ path, sha256 }) => ({ path, sha256 }))),
  )
  const reconstruction = reconstructions.find(
    (entry) => entry.slug === item.slug && entry.sourceSignature === sourceSignature,
  )
  if (reconstructionMode && !reconstruction) continue
  if (
    reconstruction?.existingVisualRepair ||
    reconstruction?.offlineControlsRepair ||
    reconstruction?.offlineControlsRepairV21 ||
    reconstruction?.offlineControlsRepairV3 ||
    reconstruction?.offlineControlsRepairV4 ||
    reconstruction?.offlineControlsRepairV5 ||
    reconstruction?.offlineControlsRepairV6 ||
    reconstruction?.offlineControlsRepairV7 ||
    reconstruction?.offlineControlsRepairV8 ||
    reconstruction?.offlineControlsRepairV9 ||
    reconstruction?.offlineControlsRepairV11 ||
    reconstruction?.offlineControlsRepairV13 ||
    reconstruction?.offlineControlsRepairV15 ||
    reconstruction?.offlineControlsRepairV18 ||
    reconstruction?.offlineControlsRepairV23 ||
    reconstruction?.offlineControlsRepairV25 ||
    reconstruction?.offlineControlsRepairV29 ||
    reconstruction?.offlineControlsRepairV30 ||
    reconstruction?.offlineControlsRepairV32 ||
    reconstruction?.offlineControlsRepairV34 ||
    reconstruction?.offlineControlsRepairV35 ||
    reconstruction?.offlineControlsRepairV37 ||
    reconstruction?.offlineControlsRepairV38 ||
    reconstruction?.offlineControlsRepairV45 ||
    reconstruction?.offlineControlsRepairV46 ||
    reconstruction?.offlineControlsRepairV55 ||
    reconstruction?.offlineControlsRepairV60 ||
    reconstruction?.offlineControlsRepairV65 ||
    reconstruction?.offlineControlsRepairV94 ||
    reconstruction?.offlineControlsRepairV134 ||
    reconstruction?.responsiveRepairV3
  )
    continue
  if (reconstruction?.layoutRepair && reconstruction.layoutRepair.moduleSha256 !== layoutModuleHash)
    throw new Error('LAYOUT_MODULE_HASH_MISMATCH: ' + item.slug)
  const responsiveRepair = responsiveRepairs.find(
    (repair) => repair.slug === item.slug && repair.sourceSignature === sourceSignature,
  )
  if (
    responsiveRepair &&
    ![
      'media-width-containment-v2',
      'mobile-horizontal-pan-v1',
      'all-width-horizontal-pan-v1',
    ].includes(responsiveRepair.strategy)
  )
    throw new Error('UNSUPPORTED_RESPONSIVE_REPAIR')
  let verifiedTransportUrls = []
  if (item.legacyCompiled) {
    let dependencies
    try {
      dependencies = JSON.parse(
        await readFile(path.join(cache, item.slug, 'dependencies.json'), 'utf8'),
      )
    } catch {
      continue /* Still waiting for this source's dependency checkpoint. */
    }
    const sourceSignature = hash(
      JSON.stringify(item.files.map(({ path, sha256 }) => ({ path, sha256 }))),
    )
    if (dependencies.sourceSignature !== sourceSignature)
      throw new Error('DEPENDENCY_SOURCE_MISMATCH: ' + item.slug)
    Object.assign(item, {
      codepenAssets: dependencies.codepenAssets,
      externalOrigins: dependencies.externalOrigins,
      stylesheets: dependencies.stylesheets,
      dynamicAssetOrigins: dependencies.dynamicAssetOrigins ?? [],
    })
    try {
      const observed = JSON.parse(
        await readFile(path.join(cache, item.slug, 'observed-resources.json'), 'utf8'),
      )
      if (
        observed.complete &&
        observed.sourceSignature === sourceSignature &&
        observed.sourceDocumentSha256 === item.sourceDocument.sha256 &&
        observed.referenceUrl === item.referenceUrl
      ) {
        const successful = new Set(
          observed.resources
            .filter(
              (resource) =>
                resource.status >= 200 &&
                resource.status < 300 &&
                resource.frame === 'original-result-srcdoc',
            )
            .map((resource) => new URL(resource.url).origin),
        )
        item.externalOrigins = [
          ...new Set([
            ...item.externalOrigins,
            ...observed.origins.filter((origin) => successful.has(origin)),
          ]),
        ].sort()
        verifiedTransportUrls = [
          ...new Set(
            observed.resources
              .filter(
                (resource) =>
                  resource.transportUpgradeFrom &&
                  resource.status >= 200 &&
                  resource.status < 300 &&
                  resource.frame === 'original-result-srcdoc',
              )
              .map((resource) => resource.url),
          ),
        ].sort()
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
  const fontVendorRepair = fontVendorRepairs.find(
    (repair) =>
      repair.slug === item.slug &&
      repair.status === 'acquired' &&
      repair.sourceSignature === sourceSignature,
  )
  if (fontVendorRepair) validateFontVendorAssets(fontVendorRepair.assets)
  if (fontVendorRepair)
    item.codepenAssets = [...(item.codepenAssets ?? []), ...fontVendorRepair.assets]
  const gsapStandard = reconstruction?.gsapStandard
    ? await prepareGsapStandardVendor({ appRoot: root, item, sourceSignature })
    : null
  const gsapLocalStyles = reconstruction?.gsapLocalStyles
    ? await prepareGsapLocalStyles({ appRoot: root, item, sourceSignature })
    : null
  const gsapSounds = reconstruction?.gsapSounds
    ? await prepareGsapReconstructionSounds({ appRoot: root, item, sourceSignature })
    : null
  const gsapExtraVendor = reconstruction?.gsapExtraVendor
    ? await prepareGsapExtraVendor({ appRoot: root, item, sourceSignature })
    : null
  const generatedAssets = [
    ...(gsapStandard?.assets ?? []),
    ...(gsapSounds?.assets ?? []),
    ...(gsapExtraVendor?.assets ?? []),
  ]
  const gsapSourceBytes = new Map(generatedAssets.map((asset) => [asset.path, asset.bytes]))
  if (gsapStandard)
    item.codepenAssets = (item.codepenAssets ?? []).filter(
      (asset) => !gsapStandard.excludePaths.includes(asset.path),
    )
  const files = [
    ...item.files.filter((file) => !gsapStandard?.excludePaths.includes(file.path)),
    ...(item.codepenAssets ?? []).filter((record) => record.path),
    ...generatedAssets.map(({ bytes, byteLength, ...asset }) => {
      // Raw vendor bytes are held separately and copied unchanged.
      void bytes
      return { ...asset, bytes: byteLength }
    }),
  ]
  const sourceBytes = new Map()
  const embeddedFonts = new Map()
  const fontReplacements = new Map()
  const transportOrigins = new Set()
  for (const file of files) {
    const bytes =
      gsapSourceBytes.get(file.path) ??
      (await readFile(path.join(cache, item.slug, 'files', file.path)))
    if (hash(bytes) !== file.sha256)
      throw new Error('SOURCE_HASH_MISMATCH: ' + item.slug + file.path)
    if (file.kind === 'font-vendor-metadata') {
      const metadata = JSON.parse(bytes.toString('utf8'))
      if (
        metadata.name !== file.vendor.name ||
        metadata.version !== file.vendor.version ||
        metadata.license !== 'MIT'
      )
        throw new Error('VENDOR_LICENSE_METADATA_MISMATCH')
    }
    if (
      file.kind === 'font-vendor-license' &&
      !bytes.toString('utf8').includes('Permission is hereby granted')
    )
      throw new Error('VENDOR_LICENSE_TEXT_REQUIRED')
    sourceBytes.set(file.path, bytes)
    if (!gsapSourceBytes.has(file.path) && /\.(html|css|m?js|svg)$/.test(file.path)) {
      const embedded = extractEmbeddedFonts(bytes.toString('utf8'))
      fontReplacements.set(file.path, embedded.replacements)
      for (const font of embedded.files) {
        embeddedFonts.set(font.path, { ...font, derivedFrom: file.path, sourceUrl: file.sourceUrl })
      }
      for (const origin of upgradeResourceTransport(
        bytes.toString('utf8'),
        item.externalOrigins,
        verifiedTransportUrls,
      ).origins)
        transportOrigins.add(origin)
    }
  }
  for (const { bytes, ...font } of embeddedFonts.values()) {
    files.push({ ...font, bytes: bytes.length, kind: 'embedded-font' })
    sourceBytes.set(font.path, bytes)
  }
  const transportUpgrades = [...transportOrigins].sort()
  if (transportUpgrades.length)
    item.externalOrigins = [...new Set([...item.externalOrigins, ...transportUpgrades])].sort()
  const version = hash(
    JSON.stringify({
      policyVersion,
      ...(reconstruction ? { reconstruction, reconstructionPackaging: 'adapted-source-v2' } : {}),
      ...(gsapStandard
        ? {
            gsapStandardTransform: {
              transformerSha256: gsapStandard.provenance.transformerSha256,
              repairSignature: hash(JSON.stringify(gsapStandard.repair)),
            },
          }
        : {}),
      ...(gsapLocalStyles ? { gsapLocalStyles: gsapLocalStyles.provenance } : {}),
      ...(gsapSounds ? { gsapSounds: gsapSounds.provenance } : {}),
      ...(gsapExtraVendor ? { gsapExtraVendor: gsapExtraVendor.provenance } : {}),
      ...(fontVendorRepair ? { fontVendorAssetRewrite: 'exact-url-and-owned-fonts-v2' } : {}),
      ...(transportUpgrades.length ? { transportUpgrades } : {}),
      ...(verifiedTransportUrls.length ? { verifiedTransportUrls } : {}),
      files: files.map(({ path, sha256 }) => ({ path, sha256 })),
      origins: item.externalOrigins,
      source: item.source,
      ...(responsiveRepair ? { responsiveRepair: responsiveRepair.strategy } : {}),
      ...(item.dynamicAssetOrigins?.length
        ? { dynamicAssetOrigins: item.dynamicAssetOrigins }
        : {}),
    }),
  ).slice(0, 20)
  const prefix = `/runtime/${item.slug}/${version}`
  const target = path.join(stage, prefix)
  const outputs = []
  for (const file of files) {
    let bytes = sourceBytes.get(file.path)
    if (hash(bytes) !== file.sha256)
      throw new Error('SOURCE_HASH_MISMATCH: ' + item.slug + file.path)
    if (!file.kind?.startsWith('gsap-standard-') && /\.(html|css|m?js|svg)$/.test(file.path)) {
      let text = upgradeResourceTransport(
        file.path === '/index.html'
          ? rewriteGsapLocalStyles(bytes.toString('utf8'), gsapLocalStyles)
          : bytes.toString('utf8'),
        item.externalOrigins,
        verifiedTransportUrls,
      ).text
      if (file.path === '/index.html' && gsapSounds)
        text = rewriteGsapReconstructionSounds(text, gsapSounds, prefix)
      if (file.path === '/index.html' && gsapExtraVendor)
        text = rewriteGsapExtraVendor(text, gsapExtraVendor, prefix)
      for (const [original, fontPath] of fontReplacements.get(file.path) ?? []) {
        text = text.replaceAll(original, prefix + fontPath)
      }
      if (
        file.path.endsWith('.css') &&
        (item.codepenAssets ?? []).some((asset) => asset.path === file.path)
      )
        text = resolveStylesheetUrls(
          text,
          file.resolutionUrl ?? file.sourceUrl,
          fontVendorRepair ? prefix : '',
        )
      if (gsapStandard) text = rewriteGsapStandardReferences(text, gsapStandard, prefix)
      text = rewriteSnapshotAssets(
        text,
        item.codepenAssets ?? [],
        prefix,
        item.dynamicAssetOrigins ?? [],
        Boolean(fontVendorRepair),
      )
      for (const local of item.files) {
        text = text.replaceAll(item.rawOrigin + local.path, prefix + local.path)
        for (const quote of ['"', "'", '`'])
          text = text.replaceAll(quote + local.path + quote, quote + prefix + local.path + quote)
        text = text.replaceAll('url(' + local.path + ')', 'url(' + prefix + local.path + ')')
      }
      if (file.path === '/index.html')
        text = text.replace(
          /<head([^>]*)>/i,
          `$&<base href="${prefix}/${reconstruction ? 'index.html' : ''}"><!-- Source and license: ${prefix}/LICENSE.txt -->`,
        )
      if (file.path === '/index.html' && responsiveRepair)
        text = containMobileLayout(text, responsiveRepair.strategy)
      if (reconstruction?.layoutRepair && file.path === '/index.html')
        text = injectReconstructionLayout(text, reconstruction.layoutRepair.strategy)
      if (reconstruction?.controlsRepair)
        text = repairExistingControlsSource(text, reconstruction.controlsRepair, file.path)
      if (reconstruction?.codeRepair && file.path === '/index.html')
        text = repairReconstructionCode(text, reconstruction.codeRepair)
      if (reconstruction?.sampleImages?.length)
        text = rewriteReconstructionImages(
          text,
          reconstruction.sampleImages,
          prefix,
          reconstruction.sampleImageGenerator,
        )
      bytes = Buffer.from(text)
    }
    const output = path.join(target, file.path)
    await mkdir(path.dirname(output), { recursive: true })
    await writeImmutable(output, bytes)
    outputs.push({ path: file.path, sha256: hash(bytes), bytes: bytes.length })
    if (item.dynamicAssetOrigins?.includes(new URL(file.sourceUrl).origin)) {
      const alias = dynamicAssetPath(file.sourceUrl)
      if (alias) {
        const aliasOutput = path.join(target, alias)
        await mkdir(path.dirname(aliasOutput), { recursive: true })
        await writeImmutable(aliasOutput, bytes)
        outputs.push({ path: alias, sha256: hash(bytes), bytes: bytes.length })
      }
    }
  }
  for (const url of reconstruction?.sampleImages ?? []) {
    const sample = reconstructionImage(url, reconstruction.sampleImageGenerator)
    const output = path.join(target, sample.path)
    await mkdir(path.dirname(output), { recursive: true })
    await writeImmutable(output, sample.bytes)
    outputs.push({ path: sample.path, sha256: hash(sample.bytes), bytes: sample.bytes.length })
  }
  const licenseText =
    license(item) +
    (gsapStandard ? '\n' + gsapStandard.licenseNotice : '') +
    (gsapLocalStyles ? '\n' + gsapLocalStyles.notice : '') +
    (gsapSounds ? '\n' + gsapSounds.notice : '') +
    (gsapExtraVendor ? '\n' + gsapExtraVendor.notice : '') +
    (item.sourceDocument?.resolvedCanonicalUrl &&
    item.sourceDocument.resolvedCanonicalUrl !== item.source.canonicalUrl
      ? '\nCurrent canonical: ' +
        item.sourceDocument.resolvedCanonicalUrl +
        '\nCurrent creator / copyright: ' +
        new URL(item.sourceDocument.resolvedCanonicalUrl).pathname.split('/').at(-3) +
        '\n'
      : '') +
    (item.codepenAssets ?? [])
      .filter((asset) => asset.sourceCanonicalUrl)
      .map(
        (asset) =>
          '\nAdditional public MIT dependency: ' +
          asset.sourceCanonicalUrl +
          '\nCopyright (c) ' +
          new URL(asset.sourceCanonicalUrl).pathname.split('/').at(-3) +
          '\nLicense: https://blog.codepen.io/documentation/licensing/\n',
      )
      .join('') +
    (item.codepenAssets ?? [])
      .filter((asset) => asset.kind === 'font-vendor-script')
      .map(
        (asset) =>
          '\nAdditional MIT library: ' +
          asset.vendor.name +
          '@' +
          asset.vendor.version +
          '\nOriginal library: ' +
          asset.resolutionUrl +
          '\nLicense file: ' +
          asset.vendor.licensePath +
          '\n',
      )
      .join('')
  if (reconstructionMode) {
    const reconstructionBytes =
      JSON.stringify(
        {
          decision: 'D-080',
          kind: reconstruction.kind,
          referenceStatus: 'not-verified',
          sourceCanonicalUrl: item.source.canonicalUrl,
          sourceSignature,
          ...(reconstruction.sampleImages?.length
            ? {
                sampleImages: reconstruction.sampleImages,
                sampleImageLicense: 'CC0-1.0',
                sampleImageGenerator:
                  reconstruction.sampleImageGenerator ?? 'procedural-landscape-v1',
              }
            : {}),
        },
        null,
        2,
      ) + '\n'
    await writeImmutable(path.join(target, 'RECONSTRUCTION.json'), reconstructionBytes)
    outputs.push({
      path: '/RECONSTRUCTION.json',
      sha256: hash(reconstructionBytes),
      bytes: Buffer.byteLength(reconstructionBytes),
    })
  }
  await writeImmutable(path.join(target, 'LICENSE.txt'), licenseText)
  outputs.push({
    path: '/LICENSE.txt',
    sha256: hash(licenseText),
    bytes: Buffer.byteLength(licenseText),
  })
  candidates[item.slug] = {
    ...(reconstruction
      ? { reconstruction, referenceUnavailable: 'RECONSTRUCTED_NOT_ORIGINAL_COMPARISON' }
      : {}),
    version,
    canonicalUrl: item.source.canonicalUrl,
    origins: item.externalOrigins,
    files: outputs.map((file) => file.path),
    hashes: outputs,
    title: item.title,
    provenance: {
      canonicalUrl: item.source.canonicalUrl,
      ...(reconstruction ? { reconstruction } : {}),
      sourceDocument: item.sourceDocument ?? null,
      publicEditorImport: item.publicEditorImport ?? null,
      normalizationVersion: item.normalizationVersion ?? null,
      transportUpgrades,
      ...(responsiveRepair ? { responsiveRepair } : {}),
      ...(fontVendorRepair ? { fontVendorRepair } : {}),
      ...(gsapStandard ? { gsapStandard: gsapStandard.provenance } : {}),
      ...(gsapLocalStyles ? { gsapLocalStyles: gsapLocalStyles.provenance } : {}),
      ...(verifiedTransportUrls.length ? { verifiedTransportUrls } : {}),
      inputs: files.map((file) => ({
        path: file.path,
        retrievalUrl: file.retrievalUrl ?? file.sourceUrl,
        ...(file.sourceUrlPurpose
          ? { resolutionBaseUrl: file.sourceUrl, sourceUrlPurpose: file.sourceUrlPurpose }
          : {}),
        sha256: file.sha256,
        bytes: file.bytes,
        ...(file.clientSha256
          ? { clientSha256: file.clientSha256, clientFileId: file.clientFileId }
          : {}),
        ...(file.derivedFrom ? { derivedFrom: file.derivedFrom, kind: file.kind } : {}),
        ...(file.sourceDocument ? { sourceDocument: file.sourceDocument } : {}),
        ...(file.sourceCanonicalUrl ? { sourceCanonicalUrl: file.sourceCanonicalUrl } : {}),
        ...(file.vendor ? { vendor: file.vendor } : {}),
        licenseCode:
          file.licenseCode === 'CC0-1.0'
            ? 'CC0-1.0'
            : file.vendor?.licenseCode === 'GSAP-Standard-No-Charge'
              ? file.vendor.licenseCode
              : file.vendor?.licenseCode === 'MIT' ||
                  file.sourceCanonicalUrl ||
                  (item.files.includes(file) && /\.(html|css|m?js|json|svg)$/.test(file.path))
                ? 'MIT'
                : null,
      })),
    },
    ...(item.referenceUrl
      ? {
          referenceUrl: item.referenceUrl,
          referenceFrame: item.referenceFrame,
          ...(item.referenceUnavailable ? { referenceUnavailable: item.referenceUnavailable } : {}),
        }
      : {}),
  }
}
Object.assign(
  candidates,
  await prepareAuthoredReconstructions({
    root,
    stage,
    plans: reconstructions.filter((p) => !p.authoredIndependentV2 && !p.sourceCodeAvailability),
  }),
)
Object.assign(
  candidates,
  await prepareIndependentAuthoredReconstructionsV2({ root, stage, plans: reconstructions }),
)
if (reconstructionMode) {
  Object.assign(candidates, await prepareLegacy74Controls({ root, stage }))
  Object.assign(candidates, await prepareLegacy74Stars({ root, stage }))
  Object.assign(candidates, await prepareLegacy74ControlsV2({ root, stage }))
  Object.assign(candidates, await prepareLegacy74ControlsV3({ root, stage }))
  Object.assign(candidates, await prepareLegacy74ControlsV4({ root, stage }))
  Object.assign(candidates, await prepareLegacy74ControlsV5({ root, stage }))
  Object.assign(candidates, await prepareLegacy74ControlsV6({ root, stage }))
  Object.assign(candidates, await prepareLegacy74ControlsV7({ root, stage }))
  Object.assign(candidates, await prepareLegacy74ControlsV9({ root, stage }))
  Object.assign(candidates, await prepareLegacy74ControlsV8({ root, stage }))
  Object.assign(candidates, await prepareLegacy74ControlsV10({ root, stage }))
  Object.assign(
    candidates,
    await packageResponsiveV3Prototypes({ appRoot: root, stageDirectory: stage }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV4({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV4),
      baseStage: path.join(root, '.wrangler/controls-v4-base'),
    }),
  )
  for (const key of [
    'FIFTH',
    'JQUERY_FIRST',
    'JQUERY_SECOND',
    'JQUERY_TREE',
    'IMAGES_FIRST',
    'IMAGES_SECOND',
    'PERSPECTIVE',
    'IMAGES_THIRD',
    'IMAGES_NAV',
    'IMAGES_LAST_TWO',
    'OFFICIAL_FIRST',
    'OFFICIAL_SECOND',
    'OFFICIAL_SCROLL',
  ]) {
    const repairPlan = JSON.parse(
      await readFile(
        path.join(root, '../../docs/evidence/SELF_HOSTED_RESPONSIVE_V3_' + key + '_REPAIRS.json'),
        'utf8',
      ),
    )
    Object.assign(
      candidates,
      await packageResponsiveV3Prototypes({ appRoot: root, stageDirectory: stage, repairPlan }),
    )
  }
  Object.assign(
    candidates,
    await prepareOfflineControlsV8({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV8),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV9({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV9),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV11({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV11),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV13({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV13),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV15({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV15),
    }),
  )
  const rootHoverPlan = JSON.parse(
    await readFile(
      path.join(root, '../../docs/evidence/SELF_HOSTED_ROOT_HOVER_V1_REPAIRS.json'),
      'utf8',
    ),
  )
  Object.assign(
    candidates,
    await packageResponsiveV3Prototypes({
      appRoot: root,
      stageDirectory: stage,
      repairPlan: rootHoverPlan,
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV18({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV18),
    }),
  )
  const rootHoverV2 = JSON.parse(
    await readFile(
      path.join(root, '../../docs/evidence/SELF_HOSTED_ROOT_HOVER_V2_REPAIRS.json'),
      'utf8',
    ),
  )
  Object.assign(
    candidates,
    await packageResponsiveV3Prototypes({
      appRoot: root,
      stageDirectory: stage,
      repairPlan: rootHoverV2,
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV23({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV23),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV25({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV25),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV29({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV29),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV30({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV30),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV32({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV32),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV34({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV34),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV35({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV35),
    }),
  )
  for (const part of [
    'FIRST5',
    'NEXT4',
    'SECOND5',
    'THIRD7',
    'FOURTH3',
    'FIFTH6',
    'SIXTH2',
    'BUBBLE1',
    'SCENE3',
    'INTERFACE3',
    'OFFICIAL8',
    'OFFICIAL_TIMED3',
    'NATIVE_TEXT2',
  ]) {
    const repairPlan = JSON.parse(
      await readFile(
        path.join(
          root,
          '../../docs/evidence/SELF_HOSTED_RESPONSIVE_TRANSFER_V4_' + part + '_REPAIRS.json',
        ),
        'utf8',
      ),
    )
    Object.assign(
      candidates,
      await packageResponsiveV3Prototypes({ appRoot: root, stageDirectory: stage, repairPlan }),
    )
  }
  Object.assign(
    candidates,
    await prepareOfflineControlsV37({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV37),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV38({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV38),
    }),
  )
  Object.assign(
    candidates,
    await prepareExistingVisualVariableFontV14({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.variableFontRepair),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV45({
      root,
      stage,
      plans: reconstructions.filter((p) => p.offlineControlsRepairV45),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV46({
      root,
      stage,
      plans: reconstructions.filter((p) => p.offlineControlsRepairV46),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV55({
      root,
      stage,
      plans: reconstructions.filter((p) => p.offlineControlsRepairV55),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV60({
      root,
      stage,
      plans: reconstructions.filter((p) => p.offlineControlsRepairV60),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV65({
      root,
      stage,
      plans: reconstructions.filter((p) => p.offlineControlsRepairV65),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV94({
      root,
      stage,
      plans: reconstructions.filter((p) => p.offlineControlsRepairV94),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV134({
      root,
      stage,
      plans: reconstructions.filter((p) => p.offlineControlsRepairV134),
    }),
  )
  const responsiveSecond = JSON.parse(
    await readFile(
      path.join(root, '../../docs/evidence/SELF_HOSTED_RESPONSIVE_V3_SECOND_REPAIRS.json'),
      'utf8',
    ),
  )
  Object.assign(
    candidates,
    await packageResponsiveV3Prototypes({
      appRoot: root,
      stageDirectory: stage,
      repairPlan: responsiveSecond,
    }),
  )
  const portraitRepairSlugs = new Set()
  for (const version of [26, 27, 29]) {
    const portraitPlan = JSON.parse(
      await readFile(
        path.join(
          root,
          '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V' + version + '_PLAN.json',
        ),
        'utf8',
      ),
    )
    for (const item of portraitPlan.items) portraitRepairSlugs.add(item.slug)
  }
  const portraitRepairs = reconstructions.filter((item) => portraitRepairSlugs.has(item.slug))
  if (portraitRepairs.length !== portraitRepairSlugs.size)
    throw Error('HUMAN_PORTRAIT_PLAN_MISSING')
  await assertHumanPortraitBindings({ root, items: portraitRepairs })
  const retroPlans = reconstructions.filter((plan) => plan.authoredRetroAudio)
  if (retroPlans.length) {
    const receipt = JSON.parse(
      await readFile(
        path.join(root, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V59_PLAN.json'),
        'utf8',
      ),
    )
    const moduleHash = hash(
      (await readFile(path.join(root, 'scripts/repair-retro-visuals-v59.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (moduleHash !== receipt.transformer.sha256)
      throw Error('RETRO_VISUAL_PACKAGER_HASH_MISMATCH')
    Object.assign(candidates, await prepareRetroVisualsV59({ root, stage, plans: retroPlans }))
  }
  const tvPlans = reconstructions.filter((plan) => plan.authoredTvPixels)
  if (tvPlans.length) {
    const receipt = JSON.parse(
      await readFile(
        path.join(root, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V60_PLAN.json'),
        'utf8',
      ),
    )
    const moduleHash = hash(
      (await readFile(path.join(root, 'scripts/repair-tv-glitch-v60.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (moduleHash !== receipt.transformer.sha256) throw Error('TV_VISUAL_PACKAGER_HASH_MISMATCH')
    Object.assign(candidates, await prepareTvGlitchV60({ root, stage, plans: tvPlans }))
  }
  const additionalGsapPlans = reconstructions.filter((plan) => plan.additionalGsapPluginsV1)
  if (additionalGsapPlans.length)
    Object.assign(
      candidates,
      await prepareAdditionalGsapVisuals({ root, stage, plans: additionalGsapPlans }),
    )
  Object.assign(
    candidates,
    await prepareLocalExistingVisualsV3({
      root,
      stage,
      plans: reconstructions.filter(
        (plan) =>
          plan.existingVisualRepair?.localExecution?.strategy ===
            'source-visual-local-dependencies-v3' &&
          !plan.variableFontRepair &&
          !plan.authoredRetroAudio &&
          !plan.authoredTvPixels &&
          !plan.additionalGsapPluginsV1,
      ),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV5({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV5),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV6({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV6),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV7({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV7),
    }),
  )
  const frozen = JSON.parse(
    await readFile(
      path.join(root, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_FROZEN_26.json'),
      'utf8',
    ),
  )
  const transformer = (
    await readFile(path.resolve(root, '../..', frozen.transformer.path), 'utf8')
  ).replaceAll('\r\n', '\n')
  if (hash(transformer) !== frozen.transformer.sha256)
    throw new Error('FROZEN_VISUAL_TRANSFORMER_CHANGED')
  const plans = reconstructions.filter(
    (plan) =>
      plan.existingVisualRepair &&
      !plan.existingVisualRepair.localExecution &&
      !plan.existingVisualRepair.vue2OfflineTemplate,
  )
  for (const plan of plans) {
    if (!frozen.items.some((approved) => JSON.stringify(approved) === JSON.stringify(plan)))
      throw new Error('UNFROZEN_VISUAL_REPAIR: ' + plan.slug)
    if (candidates[plan.slug]) throw new Error('RECONSTRUCTION_OWNER_CONFLICT: ' + plan.slug)
  }
  const frozenVue2 = JSON.parse(
    await readFile(
      path.join(root, '../../docs/evidence/SELF_HOSTED_VUE2_SOURCE_FROZEN_V1_PLAN.json'),
      'utf8',
    ),
  )
  for (const transformer of frozenVue2.transformers) {
    const text = (await readFile(path.resolve(root, '../..', transformer.path), 'utf8')).replaceAll(
      '\r\n',
      '\n',
    )
    if (hash(text) !== transformer.sha256) throw new Error('FROZEN_VUE2_TRANSFORMER_CHANGED')
  }
  Object.assign(
    candidates,
    await prepareVue2SourceRepairs({
      root,
      stage,
      plans: reconstructions.filter(
        (plan) =>
          plan.existingVisualRepair?.vue2OfflineTemplate &&
          !plan.existingVisualRepair.localExecution,
      ),
    }),
  )
  Object.assign(candidates, await prepareExistingVisualRepairs({ root, stage, plans }))
  Object.assign(
    candidates,
    await prepareLocalExistingVisuals({
      root,
      stage,
      plans: reconstructions.filter(
        (plan) =>
          plan.existingVisualRepair?.localExecution?.strategy ===
          'frozen-visual-local-dependencies-v2',
      ),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV3({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV3),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV21({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepairV21),
    }),
  )
  Object.assign(
    candidates,
    await prepareOfflineControlsV2({
      root,
      stage,
      plans: reconstructions.filter((plan) => plan.offlineControlsRepair),
    }),
  )
  for (const file of [
    'SELF_HOSTED_LEGACY_RESPONSIVE_FIRST6_REPAIRS.json',
    'SELF_HOSTED_LEGACY_RESPONSIVE_SECOND4_REPAIRS.json',
    'SELF_HOSTED_LEGACY_RESPONSIVE_GALLERY1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_CSS_GALLERY3_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_CONTEXT_IMAGES_FINAL3_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_THREE_FLOATING1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_OFFICIAL_FONTS2_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_PIXI_STATIC7_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_NATIVE_CSS3_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_MODERN_THREE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_JQUERY_IMAGES2_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_VUE_IMAGES2_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_MOVIE_OWL1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_SHOE_GEOMETRY1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_PIECE_TEXT1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_AGENCY_PORTFOLIO1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_CURTAINS_ISLANDS1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_CLIMB_SLIDER1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_MOBILE_SLIDER1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_THREE21_1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_SAND_DISINTEGRATION1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_NETFLIX_CARDS1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_ELECTRONIC_STORE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_STUDIO_CARDS1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_MOTION_BLUR1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_PIXEL_ROBOT1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_POINTER_PARTICLES1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_ANIMAL_CARDS1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_STICKY_FRUITS1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_LIQUID_IMAGE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_WHITE_STRIPES1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_ADVERT_TEXT1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_AUTHORED_LOTTIE2_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_PANORAMA_MEDIA1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_CROW_LOTTIE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_PIXI_STARS1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_SCROLL_MEDIA1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_ANGLED_MEDIA1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_VIDEO_GALLERY1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_VUE_HEADER1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_SIMPLYSCROLL1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_DOMINANT_LOADING1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_SCALABLE_FRAME1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_SLICED_SVG1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_TESTIMONIAL1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_OFFLINE_SKELETON1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_MATERIAL_GALLERY1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_STAG_HOTSPOTS1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_PAPER_TRIANGLE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_WINDOWS_STACK1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_PENCIL_SKETCH1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_ANIME_INTRO1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_STATIC_CHARACTER1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_LIGHTHOUSE_PARALLAX1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_STATIC_GRID2_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_BOOK_MENU1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_MERGE_IMAGE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_PARTICLE_TEXT_SECOND1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_NEON_CONTROLS1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_DIGITAL_DISPLAY1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_VR_SPACE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_THREE_CANVAS2_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_PARTICLE_TEXT1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_COSMOS_NATIVE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_NATIVE_SLIDE_IMAGE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_WEBGL_FIELD4_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_STOCKING1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_SCROLL_SPLIT1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_WARP_TEXT1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_STATIC_TYPE2_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_KINETIC_SOURCE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_WEATHER_OFFLINE1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_CROSSHAIR1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_ALONE_OCEAN1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_CHARACTER_HOVER1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_ROBOT_HERO1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_OUTDOOR_CARD1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_HOVER_BACKDROP1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_PARALLAX_HEADER1_REPAIRS.json',
    'SELF_HOSTED_RESPONSIVE_NATIVE_LOADER1_REPAIRS.json',
  ]) {
    const repairPlan = JSON.parse(
      await readFile(path.join(root, '../../docs/evidence', file), 'utf8'),
    )
    Object.assign(
      candidates,
      await packageResponsiveV3Prototypes({ appRoot: root, stageDirectory: stage, repairPlan }),
    )
  }
}
await mkdir(stage, { recursive: true })
for (const [slug, item] of Object.entries(candidates)) {
  const html = await readFile(path.join(stage, 'runtime', slug, item.version, 'index.html'), 'utf8')
  assertRestrictedRuntime(slug, item, html)
  item.entryDocument = detectRuntimeEntryDocument(slug, item.version, html)
  if (reconstructionMode)
    item.origins = reconstructionOrigins(
      item.origins,
      reconstructions.find((plan) => plan.slug === slug),
    )
}
await atomicJson(path.join(root, '../../docs/evidence/SELF_HOSTED_SOURCE_RESTRICTION_HOLDS.json'), {
  checkedAt: new Date().toISOString(),
  basis: 'explicit-source-restriction-not-generic-license-inference',
  items: restrictedSources.map((record) => ({
    slug: record.slug,
    sourceCanonicalUrl: record.sourceCanonicalUrl,
    evidence: record.evidence,
    originalSourceExcluded: true,
    state: candidates[record.slug]
      ? 'independent-prototype-prepared-not-publication-proof'
      : 'blocked-awaiting-independent-reconstruction',
  })),
})
await atomicJson(path.join(stage, 'catalog.json'), candidates)

if (process.argv[2] === 'serve') {
  let servedCatalog = candidates
  const stagedVersions = new Map(
    Object.entries(candidates).map(([slug, item]) => [slug + '/' + item.version, item]),
  )
  let catalogModified = (await stat(path.join(stage, 'catalog.json'))).mtimeMs
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1:5175')
      if (url.pathname === '/__verify__') {
        res.writeHead(200, { 'Content-Type': 'text/html' })
        res.end(
          '<style>html,body{margin:0;height:100%;overflow:hidden}iframe{width:100%;height:100%;border:0}</style><iframe sandbox="allow-scripts" title="Internal verification"></iframe>',
        )
        return
      }
      const [, , slug, version, ...parts] = url.pathname.split('/')
      const modified = (await stat(path.join(stage, 'catalog.json'))).mtimeMs
      if (modified !== catalogModified) {
        servedCatalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
        for (const [key, record] of Object.entries(servedCatalog))
          stagedVersions.set(key + '/' + record.version, record)
        catalogModified = modified
      }
      const item = stagedVersions.get(slug + '/' + version)
      const requestedFile = '/' + parts.join('/')
      const file =
        requestedFile === '/' && url.pathname.endsWith('/') && item?.entryDocument === 'directory'
          ? '/index.html'
          : requestedFile
      if (!item || item.version !== version || !item.files.includes(file))
        throw new Error('not found')
      const bytes = await readFile(path.join(stage, 'runtime', slug, version, file))
      res.writeHead(200, {
        'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream',
        'Content-Security-Policy': internalPreviewPolicy(
          `${url.origin}/runtime/${slug}/${version}/`,
          item.origins,
          file.endsWith('.txt'),
        ),
        'Access-Control-Allow-Origin': '*',
        'Referrer-Policy': 'no-referrer',
      })
      res.end(bytes)
    } catch {
      res.writeHead(404)
      res.end('Not found')
    }
  })
  server.listen(5175, '127.0.0.1', () =>
    console.log('Staged snapshots: http://127.0.0.1:5175/runtime/<slug>/<version>/index.html'),
  )
} else if (process.argv[2] === 'seed-local') {
  const published = JSON.parse(await readFile(path.join(root, outputCatalog), 'utf8'))
  const quote = (value) => "'" + String(value).replaceAll("'", "''") + "'"
  const now = quote(new Date().toISOString())
  const statements = []
  for (const slug of Object.keys(published)) {
    const item = manifest.items.find((record) => record.slug === slug)
    const source = item.source
    const canonical = quote(source.canonicalUrl)
    const penId = new URL(source.canonicalUrl).pathname.split('/').at(-1)
    const creator = new URL(source.canonicalUrl).pathname.split('/').at(-3)
    statements.push(
      `INSERT OR IGNORE INTO sources (id,type,url,canonical_url,creator_name,license_code,license_evidence_url,availability,first_seen_at,created_at,updated_at) VALUES (${quote('selfhost-source-' + slug)},'codepen',${canonical},${canonical},${quote(source.creatorName)},'MIT',${quote(source.licenseEvidenceUrl)},'available',${now},${now},${now});`,
    )
    statements.push(
      `INSERT OR IGNORE INTO animation_entries (id,source_id,slug,title,summary,search_text,content_origin,preview_kind,status,difficulty,featured,runtime_verified,published_at,created_at,updated_at) SELECT ${quote('selfhost-entry-' + slug)},id,${quote(slug)},${quote(item.title)},${quote(item.title + '의 자체 실행 검증 예제입니다.')},${quote(item.title)},'original-pen','codepen','published','intermediate',0,0,${now},${now},${now} FROM sources WHERE canonical_url=${canonical};`,
    )
    statements.push(
      `INSERT OR IGNORE INTO codepen_refs (id,animation_entry_id,pen_key,pen_id,creator_slug,canonical_url,embed_url,last_verified_at) SELECT ${quote('selfhost-ref-' + slug)},id,${quote(creator + '/' + penId)},${quote(penId)},${quote(creator)},${canonical},${quote(source.canonicalUrl.replace('/pen/', '/embed/') + '?default-tab=result&theme-id=light')},'1970-01-01T00:00:00.000Z' FROM animation_entries WHERE slug=${quote(slug)};`,
    )
  }
  await writeFile(
    path.join(root, '.wrangler/internal-preview-seed-local.sql'),
    statements.join('\n'),
  )
  console.log(
    'Prepared LOCAL-only seed. Apply with wrangler d1 execute kwak-motion-lab-local --local --file .wrangler/internal-preview-seed-local.sql',
  )
} else if (process.argv[2] === 'publish') {
  const decisions = JSON.parse(await readFile(releaseReportPath, 'utf8'))
  if (!decisions.complete) throw new Error('INCOMPLETE_RELEASE_VERIFICATION')
  const requested = process.env.SELF_HOSTED_PUBLISH_SLUGS?.split(',')
  if (
    requested &&
    (!requested.length ||
      new Set(requested).size !== requested.length ||
      requested.some((slug) => !/^[-a-z0-9]{1,128}$/.test(slug)))
  )
    throw new Error('INVALID_SELECTIVE_PUBLISH_SLUGS')
  const ready = decisions.items.filter(
    (item) =>
      (!requested || requested.includes(item.slug)) &&
      item.runtime === 'passed' &&
      (reconstructionMode ? item.reconstructionPassed : item.visual === 'passed'),
  )
  if (
    requested &&
    (ready.length !== requested.length ||
      requested.some((slug) => !ready.some((item) => item.slug === slug)))
  )
    throw new Error('SELECTIVE_PUBLISH_PROOF_MISSING')
  const catalog =
    fullCatalog || requested
      ? JSON.parse(await readFile(path.join(root, outputCatalog), 'utf8'))
      : {}
  for (const decision of ready) {
    const item = candidates[decision.slug]
    if (
      (decision.mediaValidator || reconstructionMode) &&
      (!decision.repeatValidation?.passed ||
        decision.repeatValidation.version !== decision.version ||
        decision.repeatValidation.artifactSha256 !== decision.artifactSha256 ||
        decision.repeatValidation.clockMode !== (decision.clockMode ?? 'fast-forward'))
    )
      throw new Error('REPEAT_RELEASE_PROOF_REQUIRED: ' + decision.slug)
    if (
      !item ||
      decision.version !== item.version ||
      decision.artifactSha256 !== hash(JSON.stringify(item.hashes)) ||
      decision.runtime !== 'passed' ||
      !(reconstructionMode ? decision.reconstructionPassed : decision.visual === 'passed')
    )
      throw new Error('RELEASE_GATE_FAILED: ' + decision.slug)
    if (reconstructionMode && item.reconstruction.kind === 'authored') {
      const priorBehavior = await mergeLegacy74SecondFeatureProofs(
        await mergeLegacy74StarsFeatureProofs(
          await mergeLegacy74FeatureProofs(
            JSON.parse(
              await readFile(
                path.join(
                  root,
                  '../../docs/evidence/SELF_HOSTED_AUTHORED_BEHAVIOR_2026-12-08.json',
                ),
                'utf8',
              ),
            ),
            root,
          ),
          root,
        ),
        root,
      )
      const thirdBehavior = await mergeLegacy74ThirdFeatureProofs(priorBehavior, root)
      const fourthBehavior = await mergeLegacy74FourthFeatureProofs(thirdBehavior, root)
      const fifthBehavior = await mergeLegacy74FifthFeatureProofs(fourthBehavior, root)
      const sixthBehavior = await mergeLegacy74SixthFeatureProofs(fifthBehavior, root)
      const seventhBehavior = await mergeLegacy74SeventhFeatureProofs(sixthBehavior, root)
      const eighthBehavior = await mergeLegacy74EighthFeatureProofs(seventhBehavior, root)
      const ninthBehavior = await mergeLegacy74NinthFeatureProofs(eighthBehavior, root)
      const behavior = await mergeLegacy74TenthFeatureProofs(ninthBehavior, root)
      const exact = behavior.items.filter(
        (proof) =>
          proof.slug === decision.slug &&
          proof.version === item.version &&
          proof.sourceSignature === item.reconstruction.sourceSignature &&
          proof.passed &&
          !proof.errors.length,
      )
      if (
        !behavior.complete ||
        ![1280, 390].every((width) => exact.some((proof) => proof.width === width))
      )
        throw new Error('AUTHORED_BEHAVIOR_PROOF_REQUIRED: ' + decision.slug)
    }
    await assertDeployableFiles(
      path.join(stage, 'runtime', decision.slug, item.version),
      item.hashes,
    )
    if (reconstructionMode) {
      const metadata = JSON.parse(
        await readFile(
          path.join(stage, 'runtime', decision.slug, item.version, 'RECONSTRUCTION.json'),
          'utf8',
        ),
      )
      assertReconstructionMetadata(metadata, item.canonicalUrl)
    }
    const directory = path.join(root, 'public/runtime', decision.slug, item.version)
    for (const file of item.files) {
      const output = path.join(directory, file)
      await mkdir(path.dirname(output), { recursive: true })
      const bytes = await readFile(path.join(stage, 'runtime', decision.slug, item.version, file))
      if (hash(bytes) !== item.hashes.find((entry) => entry.path === file)?.sha256)
        throw new Error('STAGED_OUTPUT_HASH_MISMATCH: ' + decision.slug + file)
      await writeImmutable(output, bytes)
    }
    const record = {
      version: item.version,
      entryDocument: item.entryDocument,
      ...(reconstructionMode
        ? {
            reconstruction: {
              kind: item.reconstruction.kind,
              referenceStatus: 'not-verified',
              label: item.reconstruction.label,
              notice: item.reconstruction.notice,
            },
          }
        : {}),
      canonicalUrl: item.canonicalUrl,
      origins: item.origins,
      files: item.files,
    }
    const thumbnail = path.join(
      root,
      'public/self-hosted-thumbnails',
      `${decision.slug}-${item.version}.png`,
    )
    await mkdir(path.dirname(thumbnail), { recursive: true })
    await copyFile(path.join(stage, 'evidence', decision.slug, 'local-1280.png'), thumbnail)
    catalog[decision.slug] = record
    console.log('published snapshot', item.title, item.hashes.length)
  }
  if (!Object.keys(catalog).length) throw new Error('NO_RELEASE_READY_SNAPSHOTS')
  await atomicJson(path.join(root, outputCatalog), catalog)
} else console.log('Prepared', Object.keys(candidates).length, 'snapshots. Use serve or publish.')
