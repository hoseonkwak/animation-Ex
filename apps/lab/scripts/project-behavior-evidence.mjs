import { createHash } from 'node:crypto'
const identity = (row) => [row.slug, row.version, row.width, row.height, row.run].join('|')
export const behaviorDocumentHash = (doc) =>
  createHash('sha256').update(JSON.stringify(doc)).digest('hex')
const commonFields = new Set([
  'slug',
  'version',
  'sourceSignature',
  'artifactSha256',
  'width',
  'height',
  'run',
  'passed',
  'errors',
  'overflow',
  'check',
  'sandbox',
  'firstCaptureSha256',
  'afterCaptureSha256',
  'finalCaptureSha256',
  'captureSha256',
  'changedPixelRatio',
  'observation',
  'evidence',
  'sourceCheckedAt',
  'sourceEvidenceSha256',
  'geometry',
  'surface',
  'sourceOnlyActivityRatio',
  'originalStatic',
  'proofBasis',
  'clockMode',
  'sourceDetailReference',
])
export async function projectBehaviorReport(report, loadEvidence) {
  const documents = new Map()
  const stats = { rows: report.items.length, projectedRows: 0, recoverableFields: 0 }
  const items = []
  for (const row of report.items) {
    if (
      typeof row.evidence !== 'string' ||
      !/^[a-f0-9]{64}$/.test(row.sourceEvidenceSha256 ?? '')
    ) {
      items.push(row)
      continue
    }
    if (!documents.has(row.evidence)) {
      const document = await loadEvidence(row.evidence)
      documents.set(row.evidence, {
        document,
        hash: document ? behaviorDocumentHash(document) : null,
      })
    }
    const { document, hash } = documents.get(row.evidence)
    if (!document) {
      items.push(row)
      continue
    }
    if (hash !== row.sourceEvidenceSha256)
      throw Error('SOURCE_EVIDENCE_HASH_CHANGED: ' + row.evidence)
    const source = document.items?.find((item) => identity(item) === identity(row))
    if (!source) {
      items.push(row)
      continue
    }
    const projected = {},
      fields = []
    for (const [key, value] of Object.entries(row)) {
      if (
        !commonFields.has(key) &&
        Object.hasOwn(source, key) &&
        JSON.stringify(source[key]) === JSON.stringify(value)
      )
        fields.push(key)
      else projected[key] = value
    }
    if (fields.length) {
      projected.sourceDetailReference = {
        file: row.evidence,
        documentSha256: hash,
        row: {
          slug: row.slug,
          version: row.version,
          width: row.width,
          height: row.height,
          run: row.run,
        },
        fields,
      }
      stats.projectedRows++
      stats.recoverableFields += fields.length
    }
    items.push(projected)
  }
  return { report: { ...report, projectionVersion: 'source-bound-common-fields-v1', items }, stats }
}
