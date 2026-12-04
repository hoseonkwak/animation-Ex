import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { prepareSnapshotDependencies } from './raw-pilot.mjs'
import { rawDirectory, evidenceRoot } from './self-hosted-paths.mjs'
import { atomicJson } from './atomic-json.mjs'
import { dynamicAssetPath } from './snapshot-assets.mjs'

const signature = (item) =>
  createHash('sha256')
    .update(JSON.stringify(item.files.map((file) => ({ path: file.path, sha256: file.sha256 }))))
    .digest('hex')
const sourcePath = path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_ACQUISITION.json')
const release = JSON.parse(
  await readFile(path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_RELEASE.json'), 'utf8'),
)
const embeddedFontSlugs = new Set(
  release.items
    .filter((item) =>
      item.views.some((view) =>
        view.localErrors.some((error) => error.startsWith("Loading the font 'data:")),
      ),
    )
    .map((item) => item.slug),
)
const platformAssetSlugs = new Set(
  release.items
    .filter((item) =>
      item.views.some((view) =>
        view.localErrors.some((error) => error.includes('https://public.codepenassets.com/')),
      ),
    )
    .map((item) => item.slug),
)
let processed = 0
while (true) {
  const manifest = JSON.parse(await readFile(sourcePath, 'utf8'))
  let pending = 0
  for (const item of manifest.items.filter(
    (record) => record.status === 'acquired' && record.legacyCompiled,
  )) {
    const file = path.join(rawDirectory, item.slug, 'dependencies.json')
    const sourceSignature = signature(item)
    let observedAssetUrls = []
    let capturedAssets = []
    try {
      const observed = JSON.parse(
        await readFile(path.join(rawDirectory, item.slug, 'observed-resources.json'), 'utf8'),
      )
      if (
        observed.complete &&
        observed.sourceSignature === sourceSignature &&
        observed.sourceDocumentSha256 === item.sourceDocument.sha256 &&
        observed.referenceUrl === item.referenceUrl
      ) {
        for (const resource of observed.resources.filter(
          (resource) =>
            resource.capture &&
            resource.status >= 200 &&
            resource.status < 300 &&
            resource.frame === 'original-result-srcdoc',
        )) {
          const capture = resource.capture
          if (!/^\/__observed_assets__\/[a-f0-9]{64}\.(js|css|json)$/.test(capture.path))
            throw new Error('INVALID_OBSERVED_CAPTURE_PATH')
          const bytes = await readFile(path.join(rawDirectory, item.slug, 'files', capture.path))
          if (
            createHash('sha256').update(bytes).digest('hex') !== capture.sha256 ||
            bytes.length !== capture.bytes
          )
            throw new Error('OBSERVED_CAPTURE_HASH_MISMATCH')
          const url = new URL(resource.sourceUrl)
          const pen =
            url.hostname === 'codepen.io' &&
            url.pathname.match(/^\/([\w-]+)\/pen\/([\w-]+)(?:\/[\w-]+)?\.(js|css)$/)
          if (
            url.protocol !== 'https:' ||
            (!pen && !['assets.codepen.io', 's.cdpn.io'].includes(url.hostname))
          )
            throw new Error('INVALID_OBSERVED_CAPTURE_URL')
          capturedAssets.push({
            sourceUrl: url.href,
            path: capture.path,
            sha256: capture.sha256,
            bytes: capture.bytes,
            retrievalMethod: 'original-preview-successful-response',
            retrievalUrl: resource.url,
            sourceDocument: observed.referenceResponse,
            ...(pen ? { sourceCanonicalUrl: `https://codepen.io/${pen[1]}/pen/${pen[2]}` } : {}),
          })
        }
        observedAssetUrls = [
          ...new Set(
            observed.resources
              .filter(
                (resource) =>
                  resource.status >= 200 &&
                  resource.status < 300 &&
                  resource.frame === 'original-result-srcdoc' &&
                  ['assets.codepen.io', 's.cdpn.io'].includes(new URL(resource.url).hostname),
              )
              .map((resource) => resource.url),
          ),
        ].sort()
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    const observedSignature = createHash('sha256')
      .update(
        JSON.stringify(
          capturedAssets.length
            ? { urls: observedAssetUrls, captures: capturedAssets }
            : observedAssetUrls,
        ),
      )
      .digest('hex')
    item.observedAssetUrls = observedAssetUrls
    item.dynamicAssetOrigins = [...new Set(observedAssetUrls.map((url) => new URL(url).origin))]
      .filter((origin) =>
        observedAssetUrls
          .filter((url) => new URL(url).origin === origin)
          .every((url) => dynamicAssetPath(url)),
      )
      .sort()
    try {
      const previous = JSON.parse(await readFile(file, 'utf8'))
      if (previous.sourceSignature === sourceSignature) {
        const needsStyleMirror =
          (embeddedFontSlugs.has(item.slug) && previous.embeddedFontsInspectionVersion !== 2) ||
          previous.externalOrigins.some((origin) =>
            ['https://assets.codepen.io', 'https://s.cdpn.io'].includes(origin),
          ) ||
          previous.stylesheets.some((style) => style.failureCode === 'STYLESHEET_TOO_LARGE')
        if (
          (previous.policyVersion === 'public-compiled-dependencies-v8' ||
            (previous.policyVersion === 'public-compiled-dependencies-v7' &&
              !platformAssetSlugs.has(item.slug) &&
              !needsStyleMirror) ||
            (previous.policyVersion === 'public-compiled-dependencies-v6' &&
              !platformAssetSlugs.has(item.slug) &&
              !needsStyleMirror)) &&
          previous.observedSignature === observedSignature &&
          (!embeddedFontSlugs.has(item.slug) || previous.embeddedFontsInspectionVersion === 2)
        )
          continue
        Object.assign(item, {
          codepenAssets: previous.codepenAssets.filter(
            (asset) =>
              !capturedAssets.some((capture) => capture.sourceUrl === asset.sourceUrl) &&
              asset.failureCode !== 'COMPILED_PEN_IDENTITY_MISMATCH' &&
              !(
                observedAssetUrls.includes(asset.sourceUrl) &&
                asset.failureCode?.startsWith('HTTP_404:')
              ),
          ),
          stylesheets: needsStyleMirror
            ? previous.stylesheets.filter(
                (style) => style.failureCode && style.failureCode !== 'STYLESHEET_TOO_LARGE',
              )
            : previous.stylesheets,
          externalOrigins: [...new Set([...item.externalOrigins, ...previous.externalOrigins])],
        })
      }
    } catch {
      /* First dependency pass for this exact source version. */
    }
    pending++
    if (capturedAssets.length)
      item.codepenAssets = [...(item.codepenAssets ?? []), ...capturedAssets]
    const [prepared] = await prepareSnapshotDependencies([item])
    const result = {
      sourceSignature,
      policyVersion: 'public-compiled-dependencies-v8',
      embeddedFontsInspected: true,
      embeddedFontsInspectionVersion: 2,
      observedSignature,
      dynamicAssetOrigins: item.dynamicAssetOrigins,
      checkedAt: new Date().toISOString(),
      codepenAssets: prepared.codepenAssets ?? [],
      stylesheets: prepared.stylesheets ?? [],
      externalOrigins: prepared.externalOrigins,
    }
    await atomicJson(file, result)
    processed++
    if (processed % 10 === 0) console.log('dependencies', processed, item.slug)
  }
  if (manifest.legacyRun?.complete && pending === 0) break
  await new Promise((resolve) => setTimeout(resolve, 1500))
}
console.log('Dependency checkpoints complete:', processed)
