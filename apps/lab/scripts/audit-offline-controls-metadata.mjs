import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

export function assertOfflineReconstructionMetadata(metadata, plan, canonicalUrl) {
  if (
    metadata.decision !== 'D-080' ||
    metadata.kind !== plan.kind ||
    metadata.referenceStatus !== 'not-verified' ||
    metadata.sourceCanonicalUrl !== canonicalUrl ||
    metadata.sourceSignature !== plan.sourceSignature ||
    !/^[a-f0-9]{64}$/.test(metadata.sourceSignature) ||
    !/^https:\/\/codepen[.]io\//.test(metadata.sourceCanonicalUrl)
  )
    throw Error('OFFLINE_TOP_LEVEL_METADATA_CONTRACT_FAILED:' + plan.slug)
}

export async function auditOfflineControlsMetadata(stage, catalog, plans) {
  const items = []
  for (const plan of plans) {
    const item = catalog[plan.slug],
      directory = path.join(stage, 'runtime', plan.slug, item.version),
      bytes = await readFile(path.join(directory, 'RECONSTRUCTION.json')),
      metadata = JSON.parse(bytes),
      license = await readFile(path.join(directory, 'LICENSE.txt'))
    assertOfflineReconstructionMetadata(metadata, plan, item.canonicalUrl)
    const metadataFile = item.hashes.find((file) => file.path === '/RECONSTRUCTION.json'),
      licenseFile = item.hashes.find((file) => file.path === '/LICENSE.txt')
    if (hash(bytes) !== metadataFile?.sha256 || hash(license) !== licenseFile?.sha256)
      throw Error('OFFLINE_METADATA_OR_LICENSE_HASH_CHANGED')
    if (
      !license.toString().includes('Kwak Motion Lab') ||
      !license.toString().includes('MIT License')
    )
      throw Error('OFFLINE_CONTRIBUTION_LICENSE_MISSING')
    items.push({
      slug: plan.slug,
      version: item.version,
      sourceSignature: metadata.sourceSignature,
      sourceCanonicalUrl: metadata.sourceCanonicalUrl,
      kind: metadata.kind,
      referenceStatus: metadata.referenceStatus,
      metadataSha256: hash(bytes),
      licenseSha256: hash(license),
      passed: true,
    })
  }
  return items
}
