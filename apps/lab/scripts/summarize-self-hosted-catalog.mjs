import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { appRoot, evidenceRoot } from './self-hosted-paths.mjs'
import { atomicJson } from './atomic-json.mjs'

const read = async (name) => JSON.parse(await readFile(path.join(evidenceRoot, name), 'utf8'))
const acquisition = await read('SELF_HOSTED_CATALOG_ACQUISITION.json')
const release = await read('SELF_HOSTED_CATALOG_RELEASE.json')
const staged = JSON.parse(
  await readFile(path.join(appRoot, '.wrangler/internal-preview-catalog/catalog.json'), 'utf8'),
)
if (!release.complete) throw new Error('CATALOG_VALIDATION_NOT_COMPLETE')
const acquired = acquisition.items.filter((item) => item.status === 'acquired')
const results = acquired.map((item) => {
  const snapshot = staged[item.slug]
  const proof = release.items.find(
    (entry) =>
      entry.slug === item.slug &&
      entry.version === snapshot?.version &&
      entry.artifactSha256 ===
        createHash('sha256').update(JSON.stringify(snapshot.hashes)).digest('hex'),
  )
  if (!proof || proof.entryComplete === false)
    throw new Error('EXACT_RELEASE_PROOF_MISSING: ' + item.slug)
  return {
    slug: item.slug,
    basis: 'exact-packaged-sandbox-release',
    version: proof.version,
    artifactSha256: proof.artifactSha256,
    runtimeStatus: proof.runtime,
    comparisonStatus: proof.visual,
    ...(proof.failureCode ? { failureCode: proof.failureCode } : {}),
    viewports: proof.views.map((view) => ({
      width: view.width,
      height: view.height,
      localErrors: view.localErrors,
      referenceErrors: view.referenceErrors,
      blockedCodepenRequests: view.blockedCodepen.length,
      localContent: view.localContent,
      runtimePassed: view.runtimePassed,
      pixelComparisonPassed: view.visualPassed,
      differingPixelRatio: view.differingPixelRatio,
    })),
  }
})
const count = (state) => acquisition.items.filter((item) => item.status === state).length
const ready = results.filter(
  (item) => item.runtimeStatus === 'passed' && item.comparisonStatus === 'passed',
)
await atomicJson(path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_PROVENANCE.json'), {
  checkedAt: new Date().toISOString(),
  items: acquired.map((item) => {
    const snapshot = staged[item.slug]
    return {
      slug: item.slug,
      version: snapshot.version,
      artifactSha256: createHash('sha256').update(JSON.stringify(snapshot.hashes)).digest('hex'),
      ...snapshot.provenance,
    }
  }),
})
await atomicJson(path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_RUNTIME.json'), {
  checkedAt: new Date().toISOString(),
  complete: true,
  basis: 'exact-packaged-sandbox-release',
  note: 'Actual packaged runtime results; this does not claim a separate raw-source execution pass.',
  sourceCandidates: acquisition.items.length,
  acquisitionFailures: count('failed'),
  sourceBlocked: count('blocked'),
  pending: count('pending'),
  selected: results.length,
  acquired: acquired.length,
  runtimePassed: results.filter((item) => item.runtimeStatus === 'passed').length,
  pixelComparisonPassed: ready.length,
  readyForExpansion: ready.length === acquisition.items.length,
  results,
})
await atomicJson(path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_STATUS.json'), {
  checkedAt: new Date().toISOString(),
  total: acquisition.items.length,
  acquired: acquired.length,
  releaseReady: ready.length,
  unavailable: acquisition.items
    .filter((item) => item.status !== 'acquired')
    .map((item) => ({
      slug: item.slug,
      title: item.title,
      sourceUrl: item.source?.canonicalUrl ?? item.legacyAttempt?.url,
      status: item.status,
      reason: item.failureCode,
    })),
  held: results
    .filter((item) => !ready.some((passed) => passed.slug === item.slug))
    .map((item) => ({
      slug: item.slug,
      runtime: item.runtimeStatus,
      visual: item.comparisonStatus,
      failureCode: item.failureCode,
      errors: [
        ...new Set(
          item.viewports.flatMap((view) => [...view.localErrors, ...view.referenceErrors]),
        ),
      ],
    })),
})
console.log(
  JSON.stringify({
    total: acquisition.items.length,
    acquired: acquired.length,
    releaseReady: ready.length,
    unavailable: acquisition.items.length - acquired.length,
    held: results.length - ready.length,
  }),
)
