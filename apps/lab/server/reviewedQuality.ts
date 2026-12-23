import { invalidateCatalog } from './catalogMetrics'
import policy from './reviewedQualityHold.json'
import { internalPreview } from './internalPreview'
import { IngestionApiError } from './ingestion'

export const reviewedQualityPolicy = policy
function fail(code: string): never {
  throw new IngestionApiError(409, code, code)
}

// Source-bound, reversible rollback of the pre-D085 bootstrap exception only.
export async function applyReviewedQualityHold(raw: string, db: D1Database) {
  let input: { policyId?: unknown; slug?: unknown }
  try {
    input = JSON.parse(raw)
  } catch {
    fail('QUALITY_HOLD_INVALID_REQUEST')
  }
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).some((k) => !['policyId', 'slug'].includes(k)) ||
    input.policyId !== policy.policyId ||
    typeof input.slug !== 'string'
  )
    fail('QUALITY_HOLD_INVALID_REQUEST')
  const item = policy.items.find((i) => i.slug === input.slug)
  if (!item) fail('QUALITY_HOLD_OUT_OF_SCOPE')
  const row = await db
    .prepare(
      `SELECT e.id,e.title,e.status,e.runtime_verified,c.id candidate_id,c.version,c.metadata_json,s.canonical_url
    FROM animation_entries e JOIN candidates c ON c.id=e.candidate_id AND c.source_id=e.source_id
    JOIN sources s ON s.id=e.source_id JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.canonical_url=s.canonical_url AND p.active=1 WHERE e.slug=?`,
    )
    .bind(item.slug)
    .first<{
      id: string
      title: string
      status: string
      runtime_verified: number
      candidate_id: string
      version: number
      metadata_json: string
      canonical_url: string
    }>()
  if (!row || row.canonical_url !== item.canonicalUrl || row.title !== item.previousTitle)
    fail('QUALITY_HOLD_IDENTITY_CHANGED')
  const root = JSON.parse(row.metadata_json) as Record<string, unknown>
  const previous = root.qualityReview as { policyId?: string } | undefined
  if (row.status === 'draft' && previous?.policyId === policy.policyId)
    return { slug: item.slug, held: true, alreadyApplied: true }
  const hosting = root.selfHosting as { state?: string; version?: string } | undefined
  if (
    row.status !== 'published' ||
    row.runtime_verified !== 0 ||
    hosting?.state !== 'blocked' ||
    internalPreview(item.slug, item.canonicalUrl, hosting?.version)
  )
    fail('QUALITY_HOLD_NO_LONGER_ELIGIBLE')
  const token = crypto.randomUUID(),
    now = new Date().toISOString()
  const next = JSON.stringify({
    ...root,
    qualityReview: {
      policyId: policy.policyId,
      reason: 'SOURCE_AND_RUNTIME_VERIFICATION_REQUIRED',
      checkedAt: now,
      token,
    },
  })
  const actor = [
    ...new Uint8Array(
      await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode('owner-approval:' + policy.policyId),
      ),
    ),
  ]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  await db.batch([
    invalidateCatalog(db),
    db
      .prepare(
        `UPDATE candidates SET metadata_json=?,version=version+1,updated_at=? WHERE id=? AND version=? AND metadata_json=?
      AND EXISTS(SELECT 1 FROM animation_entries e JOIN sources s ON s.id=e.source_id JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.active=1 AND p.canonical_url=s.canonical_url
      WHERE e.id=? AND e.candidate_id=candidates.id AND e.status='published' AND e.runtime_verified=0 AND e.title=? AND s.canonical_url=?)`,
      )
      .bind(
        next,
        now,
        row.candidate_id,
        row.version,
        row.metadata_json,
        row.id,
        item.previousTitle,
        item.canonicalUrl,
      ),
    db
      .prepare(
        `UPDATE animation_entries SET status='draft',published_at=NULL,updated_at=? WHERE id=? AND status='published'
      AND EXISTS(SELECT 1 FROM candidates c WHERE c.id=? AND c.version=? AND c.metadata_json=?)`,
      )
      .bind(now, row.id, row.candidate_id, row.version + 1, next),
    db
      .prepare(
        `INSERT INTO review_decisions(id,target_type,target_id,decision,reason_code,note,changes_json,actor_email_hash,created_at)
      SELECT ?,'entry',?,'unpublish','quality-verification-required',?,?,?,?
      WHERE EXISTS(SELECT 1 FROM animation_entries e JOIN candidates c ON c.id=e.candidate_id WHERE e.id=? AND e.status='draft' AND c.version=? AND c.metadata_json=?)`,
      )
      .bind(
        token,
        row.id,
        '소유자 요청: 코드·실행·제목 검증을 마친 뒤 다시 공개합니다. 고장 판정이나 물리 삭제가 아닙니다.',
        JSON.stringify({
          policyId: policy.policyId,
          previousTitle: row.title,
          canonicalUrl: item.canonicalUrl,
          from: 'published',
          to: 'draft',
        }),
        actor,
        now,
        row.id,
        row.version + 1,
        next,
      ),
    db
      .prepare(
        `UPDATE auto_publication_items SET status='rolled-back' WHERE entry_id=? AND status='published'
      AND EXISTS(SELECT 1 FROM candidates c WHERE c.id=? AND c.version=? AND c.metadata_json=?)`,
      )
      .bind(row.id, row.candidate_id, row.version + 1, next),
  ])
  const after = await db
    .prepare(
      `SELECT e.status,c.metadata_json FROM animation_entries e JOIN candidates c ON c.id=e.candidate_id WHERE e.id=?`,
    )
    .bind(row.id)
    .first<{ status: string; metadata_json: string }>()
  if (after?.status !== 'draft' || after.metadata_json !== next) fail('QUALITY_HOLD_CAS_CONFLICT')
  return { slug: item.slug, held: true, alreadyApplied: false }
}
