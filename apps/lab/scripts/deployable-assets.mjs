import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { atomicJson } from './atomic-json.mjs'
import { appRoot, evidenceRoot } from './self-hosted-paths.mjs'
const marker =
  /DO NOT DEPLOY THIS FILE|This is a trial version that only works locally|[A-Za-z][A-Za-z0-9]*\s+is\s+a\s+Club\s+GreenSock\s+membership\s+benefit|only\s+for\s+trial\s+use\s+on\s+codepen\.io/i
const restrictedSha256 = new Set([
  '05941c1fcb96c4035bb383052651741220816df1b031175b7a643cd9ed4b20b6',
])
export function nonDeployableLibrary(bytes) {
  return (
    marker.test(Buffer.isBuffer(bytes) ? bytes.toString('utf8') : bytes) ||
    restrictedSha256.has(createHash('sha256').update(bytes).digest('hex'))
  )
}
export async function assertDeployableFiles(directory, files) {
  for (const file of files) {
    if (!/[.](?:html|m?js)$/i.test(file.path)) continue
    const bytes = await readFile(path.join(directory, file.path))
    if (nonDeployableLibrary(bytes)) throw new Error('NON_DEPLOYABLE_DEPENDENCY: ' + file.path)
  }
}
export function assertReconstructionMetadata(metadata, canonicalUrl) {
  if (
    !metadata ||
    metadata.decision !== 'D-080' ||
    metadata.referenceStatus !== 'not-verified' ||
    metadata.sourceCanonicalUrl !== canonicalUrl
  )
    throw new Error('RECONSTRUCTION_METADATA_CONTRACT_MISMATCH')
}
if (process.argv[2] === 'quarantine') {
  const audit = JSON.parse(
    await readFile(path.join(evidenceRoot, 'SELF_HOSTED_TRIAL_ASSET_AUDIT.json'), 'utf8'),
  )
  const originalPath = path.join(appRoot, 'server/internalPreviewCatalog.json')
  const reconstructedPath = path.join(appRoot, 'server/reconstructedPreviewCatalog.json')
  const original = JSON.parse(await readFile(originalPath, 'utf8'))
  const reconstructed = JSON.parse(await readFile(reconstructedPath, 'utf8'))
  const reportPath = path.join(evidenceRoot, 'SELF_HOSTED_RECONSTRUCTION_RELEASE.json')
  const report = JSON.parse(await readFile(reportPath, 'utf8'))
  if (!report.complete) throw new Error('OTHER_VERIFICATION_RUNNING')
  const items = []
  for (const entry of audit.items) {
    const type =
      original[entry.slug]?.version === entry.version
        ? 'original'
        : reconstructed[entry.slug]?.version === entry.version
          ? 'reconstructed'
          : null
    if (!type) throw new Error('AUDIT_CATALOG_CHANGED: ' + entry.slug)
    const source = type === 'original' ? original : reconstructed
    const bytes = await readFile(
      path.join(appRoot, 'public/runtime', entry.slug, entry.version, entry.path),
    )
    if (
      createHash('sha256').update(bytes).digest('hex') !== entry.sha256 ||
      !nonDeployableLibrary(bytes)
    )
      throw new Error('INVALID_TRIAL_AUDIT')
    items.push({
      ...entry,
      catalogKind: type,
      previousSnapshot: source[entry.slug],
      reason: 'DOMAIN_RESTRICTED_TRIAL_NOT_DEPLOYABLE',
    })
    delete source[entry.slug]
    const proof = report.items.find(
      (item) => item.slug === entry.slug && item.version === entry.version,
    )
    if (proof) {
      proof.reconstructionPassed = false
      proof.publication = 'quarantined'
      proof.releaseFailureCode = 'DOMAIN_RESTRICTED_TRIAL_NOT_DEPLOYABLE'
    }
  }
  report.passed = report.items.filter(
    (item) => item.runtime === 'passed' && item.reconstructionPassed,
  ).length
  await atomicJson(path.join(evidenceRoot, 'SELF_HOSTED_TRIAL_QUARANTINE.json'), {
    checkedAt: new Date().toISOString(),
    basis: 'explicit-restricted-distribution-header',
    complete: true,
    items,
  })
  await atomicJson(originalPath, original)
  await atomicJson(reconstructedPath, reconstructed)
  await atomicJson(reportPath, report)
  console.log(
    'Quarantined:',
    items.length,
    'original:',
    items.filter((item) => item.catalogKind === 'original').length,
    'reconstructed:',
    items.filter((item) => item.catalogKind === 'reconstructed').length,
  )
}
