import { invalidateCatalog } from './catalogMetrics'
import { IngestionApiError } from './ingestion'
import { applyReviewedQualityHold, reviewedQualityPolicy } from './reviewedQuality'

// Owner-approved D-087 disposition. This is not a general deletion API.
export const emptyTemplatePolicy = {
  id: 'D087-empty-template-v1',
  slug: 'pen-01m9csqv72b10hwfneehhe45gg',
  canonicalUrl: 'https://codepen.io/editor/chriscoyier/pen/01a0646d-5329-74ca-b310-86bcc8c53766',
  sourceSignature: 'd1e66fbca2425fd19d96c1ae6af23a8c15c7d76b9124e4a6b5ba4b65f33bc91c',
  origin: 'https://01a0646d-5329-74ca-b310-86bcc8c53766.codepenusercontent.com',
  files: [
    {
      path: '/index.html',
      bytes: 332,
      sha256: '5cc7118be2b7b84e095a7ded643e4dedb737478eef4a715cbb70a6152d6a546e',
    },
    {
      path: '/script.cd372fb85148700fa880.js',
      bytes: 0,
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    },
    {
      path: '/style.49181e5827bba49f3d70.css',
      bytes: 442,
      sha256: '91600b1c96e0aec54105428d055cb874c85e8da2a9ddb93a2b43056c896632e3',
    },
  ],
} as const

function fail(code: string): never {
  throw new IngestionApiError(409, code, code)
}
async function hash(bytes: ArrayBuffer) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
export async function verifyEmptyTemplateSource() {
  for (const file of emptyTemplatePolicy.files) {
    const response = await fetch(emptyTemplatePolicy.origin + file.path, {
      method: 'GET',
      credentials: 'omit',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    })
    if (response.status !== 200) {
      await response.body?.cancel()
      fail('EMPTY_TEMPLATE_SOURCE_HTTP_' + response.status)
    }
    const chunks: Uint8Array[] = []
    let size = 0
    const reader = response.body?.getReader()
    if (reader)
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        size += value.byteLength
        if (size > file.bytes) {
          await reader.cancel()
          fail('EMPTY_TEMPLATE_SOURCE_CHANGED')
        }
        chunks.push(value)
      }
    const bytes = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.byteLength
    }
    if (size !== file.bytes || (await hash(bytes.buffer)) !== file.sha256)
      fail('EMPTY_TEMPLATE_SOURCE_CHANGED')
  }
  return true
}

// The verifier dependency is internal test injection, never supplied by request data.
export async function applyReviewedTemplateDisposition(
  raw: string,
  db: D1Database,
  verifySource = verifyEmptyTemplateSource,
) {
  let input: unknown
  try {
    input = JSON.parse(raw)
  } catch {
    fail('EMPTY_TEMPLATE_INVALID_REQUEST')
  }
  if (
    input &&
    typeof input === 'object' &&
    (input as { policyId?: unknown }).policyId === reviewedQualityPolicy.policyId
  )
    return applyReviewedQualityHold(raw, db)
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).length !== 1 ||
    (input as { policyId?: unknown }).policyId !== emptyTemplatePolicy.id
  )
    fail('EMPTY_TEMPLATE_INVALID_REQUEST')
  const row = await db
    .prepare(
      `SELECT e.id entry_id,e.status,c.id candidate_id,c.version,c.metadata_json,s.canonical_url
    FROM animation_entries e JOIN candidates c ON c.id=e.candidate_id AND c.source_id=e.source_id JOIN sources s ON s.id=e.source_id
    JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.canonical_url=s.canonical_url AND p.active=1
    WHERE e.slug=?`,
    )
    .bind(emptyTemplatePolicy.slug)
    .first<{
      entry_id: string
      status: string
      candidate_id: string
      version: number
      metadata_json: string
      canonical_url: string
    }>()
  if (!row || row.canonical_url !== emptyTemplatePolicy.canonicalUrl)
    fail('EMPTY_TEMPLATE_IDENTITY_CHANGED')
  let metadata: Record<string, unknown>
  try {
    metadata = JSON.parse(row.metadata_json)
  } catch {
    fail('EMPTY_TEMPLATE_METADATA_INVALID')
  }
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata))
    fail('EMPTY_TEMPLATE_METADATA_INVALID')
  const hosting = metadata.selfHosting as Record<string, unknown> | undefined
  if (row.status === 'unpublished' && hosting?.reviewedDisposition === emptyTemplatePolicy.id)
    return { policyId: emptyTemplatePolicy.id, unpublished: true, alreadyApplied: true }
  if (row.status !== 'published' || hosting?.state === 'leased') fail('EMPTY_TEMPLATE_NOT_ELIGIBLE')
  await verifySource()
  const actorHash = await hash(
    new TextEncoder().encode('owner-approval:' + emptyTemplatePolicy.id).buffer,
  )
  const token = crypto.randomUUID(),
    now = new Date().toISOString(),
    next = JSON.stringify({
      ...metadata,
      selfHosting: {
        ...hosting,
        state: 'blocked',
        leaseToken: null,
        leaseExpiresAt: null,
        failureCode: 'EMPTY_TEMPLATE_UNPUBLISHED',
        reviewedDisposition: emptyTemplatePolicy.id,
        reviewedSourceSignature: emptyTemplatePolicy.sourceSignature,
        reviewedDispositionToken: token,
        reviewedAt: now,
      },
    })
  await db.batch([
    invalidateCatalog(db),
    db
      .prepare(
        `UPDATE candidates SET metadata_json=?,version=version+1,updated_at=?
      WHERE id=? AND version=? AND metadata_json=? AND EXISTS(SELECT 1 FROM animation_entries e JOIN sources s ON s.id=e.source_id JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.canonical_url=s.canonical_url AND p.active=1 WHERE e.id=? AND e.candidate_id=candidates.id AND e.slug=? AND s.canonical_url=? AND e.status='published')`,
      )
      .bind(
        next,
        now,
        row.candidate_id,
        row.version,
        row.metadata_json,
        row.entry_id,
        emptyTemplatePolicy.slug,
        emptyTemplatePolicy.canonicalUrl,
      ),
    db
      .prepare(
        `UPDATE animation_entries SET status='unpublished',published_at=NULL,updated_at=?
      WHERE id=? AND status='published' AND EXISTS(SELECT 1 FROM candidates WHERE id=? AND version=? AND metadata_json=?)`,
      )
      .bind(now, row.entry_id, row.candidate_id, row.version + 1, next),
    db
      .prepare(
        `INSERT INTO review_decisions(id,target_type,target_id,decision,reason_code,note,changes_json,actor_email_hash,created_at)
      SELECT ?,'entry',?,'unpublish','empty-template',?,?,?,?
      WHERE EXISTS(SELECT 1 FROM candidates c JOIN animation_entries e ON e.candidate_id=c.id
      WHERE c.id=? AND c.version=? AND c.metadata_json=? AND e.id=? AND e.status='unpublished')`,
      )
      .bind(
        token,
        row.entry_id,
        '소유자 승인: 실제 예제 내용이 없는 CodePen 기본 템플릿.',
        JSON.stringify({
          policyId: emptyTemplatePolicy.id,
          sourceSignature: emptyTemplatePolicy.sourceSignature,
        }),
        actorHash,
        now,
        row.candidate_id,
        row.version + 1,
        next,
        row.entry_id,
      ),
    db
      .prepare(
        `UPDATE auto_publication_items SET status='rolled-back' WHERE entry_id=? AND status='published'
      AND EXISTS(SELECT 1 FROM candidates WHERE id=? AND version=? AND metadata_json=?)`,
      )
      .bind(row.entry_id, row.candidate_id, row.version + 1, next),
  ])
  const result = await db
    .prepare(
      `SELECT e.status,c.metadata_json FROM animation_entries e JOIN candidates c ON c.id=e.candidate_id WHERE e.id=?`,
    )
    .bind(row.entry_id)
    .first<{ status: string; metadata_json: string }>()
  if (result?.status !== 'unpublished' || result.metadata_json !== next)
    fail('EMPTY_TEMPLATE_CAS_CONFLICT')
  return { policyId: emptyTemplatePolicy.id, unpublished: true, alreadyApplied: false }
}
