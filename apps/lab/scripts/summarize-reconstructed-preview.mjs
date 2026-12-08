import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { appRoot, evidenceRoot } from './self-hosted-paths.mjs'
import { atomicJson } from './atomic-json.mjs'
const read = async (name) => JSON.parse(await readFile(path.join(evidenceRoot, name), 'utf8'))
const inventory = await read('SELF_HOSTED_CATALOG_INVENTORY.json')
const release = await read('SELF_HOSTED_RECONSTRUCTION_RELEASE.json')
const originals = JSON.parse(
  await readFile(path.join(appRoot, 'server/internalPreviewCatalog.json'), 'utf8'),
)
const reconstructions = JSON.parse(
  await readFile(path.join(appRoot, 'server/reconstructedPreviewCatalog.json'), 'utf8'),
)
const triage = await read('SELF_HOSTED_CATALOG_REPAIR_TRIAGE.json')
if (!release.complete) throw new Error('INCOMPLETE_RECONSTRUCTION_VERIFICATION')
for (const [slug, item] of Object.entries(reconstructions)) {
  const proof = release.items.find((entry) => entry.slug === slug && entry.version === item.version)
  if (
    originals[slug] ||
    !proof?.reconstructionPassed ||
    !proof.repeatValidation?.passed ||
    proof.runtime !== 'passed' ||
    proof.referenceComparison !== 'not-verified'
  )
    throw new Error('INVALID_RECONSTRUCTION_CATALOG: ' + slug)
}
const known = new Set(inventory.items.map((item) => item.slug))
const converted = new Set([...Object.keys(originals), ...Object.keys(reconstructions)])
if ([...converted].some((slug) => !known.has(slug))) throw new Error('UNKNOWN_CONVERSION_SLUG')
const remaining = inventory.items
  .filter((item) => !converted.has(item.slug))
  .map((item) => {
    const proof = release.items.find((entry) => entry.slug === item.slug)
    const previous = triage.items.find((entry) => entry.slug === item.slug)
    return {
      slug: item.slug,
      title: item.title,
      originalCauses: previous?.causes ?? [],
      ...(proof
        ? {
            reconstruction: {
              runtime: proof.runtime,
              activityPassed: proof.reconstructionPassed ?? false,
              failureCode: proof.failureCode ?? null,
              errors: [...new Set(proof.views.flatMap((view) => view.localErrors))],
            },
          }
        : {}),
    }
  })
const status = {
  checkedAt: new Date().toISOString(),
  basis: 'local-release-catalogs-not-production-proof',
  total: inventory.total,
  originalCompared: Object.keys(originals).length,
  reconstructed: Object.keys(reconstructions).length,
  authored: Object.values(reconstructions).filter((item) => item.reconstruction.kind === 'authored')
    .length,
  adaptedOriginal: Object.values(reconstructions).filter(
    (item) => item.reconstruction.kind === 'adapted-original',
  ).length,
  converted: converted.size,
  remaining: remaining.length,
  expansionComplete: remaining.length === 0,
  reconstructionInspected: release.items.length,
  items: remaining,
}
await atomicJson(path.join(evidenceRoot, 'SELF_HOSTED_CONVERSION_STATUS.json'), status)
console.log(JSON.stringify({ ...status, items: undefined }))
