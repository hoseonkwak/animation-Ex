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
      .update(JSON.stringify(observedAssetUrls))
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
          previous.externalOrigins.some((origin) =>
            ['https://assets.codepen.io', 'https://s.cdpn.io'].includes(origin),
          ) || previous.stylesheets.some((style) => style.failureCode === 'STYLESHEET_TOO_LARGE')
        if (
          (previous.policyVersion === 'public-compiled-dependencies-v7' ||
            (previous.policyVersion === 'public-compiled-dependencies-v6' && !needsStyleMirror)) &&
          previous.observedSignature === observedSignature
        )
          continue
        Object.assign(item, {
          codepenAssets: previous.codepenAssets.filter(
            (asset) =>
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
    const [prepared] = await prepareSnapshotDependencies([item])
    const result = {
      sourceSignature,
      policyVersion: 'public-compiled-dependencies-v7',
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
