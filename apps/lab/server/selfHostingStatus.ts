import reconstructions from './reconstructedPreviewCatalog.json'
import rebuilt from './rebuiltPreviewCatalog.json'
const metadata = "CASE WHEN json_valid(c.metadata_json) THEN c.metadata_json ELSE '{}' END"
const required = `json_extract(${metadata}, '$.selfHosting.required') = 1`
export async function listReadySelfHosting(db: D1Database) {
  const result = await db
    .prepare(
      `SELECT c.id AS candidateId, e.slug,
    json_extract(${metadata}, '$.selfHosting.version') AS version,
    json_extract(${metadata}, '$.selfHosting.commit') AS "commit"
    FROM candidates c JOIN animation_entries e ON e.candidate_id=c.id
    WHERE ${required} AND json_extract(${metadata}, '$.selfHosting.state')='ready'
      AND c.status IN ('analyzing','review','approved') AND e.status IN ('draft','published')
    ORDER BY c.updated_at, c.id LIMIT 200`,
    )
    .all<{ candidateId: string; slug: string; version: string; commit: string }>()
  return { items: result.results }
}
export async function readSelfHostingSummary(db: D1Database) {
  const states = await db
    .prepare(
      `SELECT json_extract(${metadata}, '$.selfHosting.state') AS state, COUNT(*) AS count
    FROM candidates c WHERE ${required} GROUP BY state`,
    )
    .all<{ state: string; count: number }>()
  const latest = await db
    .prepare(
      `SELECT c.id, e.slug, e.title, e.status AS entryStatus,
    json_extract(${metadata}, '$.selfHosting.state') AS state,
    COALESCE(json_extract(${metadata}, '$.selfHosting.attempts'),0) AS attempts,
    json_extract(${metadata}, '$.selfHosting.failureCode') AS failureCode,
    json_extract(${metadata}, '$.selfHosting.version') AS version, c.updated_at AS updatedAt
    FROM candidates c JOIN animation_entries e ON e.candidate_id=c.id
    WHERE ${required} ORDER BY c.updated_at DESC,c.id LIMIT 15`,
    )
    .all<{
      id: string
      slug: string
      title: string
      entryStatus: string
      state: string
      attempts: number
      failureCode: string | null
      version: string | null
      updatedAt: string
    }>()
  const entries = await db
    .prepare(
      `SELECT c.id,e.slug,e.status,s.canonical_url,
    json_extract(${metadata}, '$.selfHosting.state') AS state
    FROM candidates c JOIN animation_entries e ON e.candidate_id=c.id AND e.source_id=c.source_id
    JOIN sources s ON s.id=e.source_id WHERE ${required}`,
    )
    .all<{
      id: string
      slug: string
      status: string
      canonical_url: string
      state: string
    }>()
  const counts: Record<string, number> = Object.fromEntries(
    states.results.map((row) => [row.state, row.count]),
  )
  const effective = new Map<string, string>()
  for (const row of entries.results) {
    const snapshot =
      (reconstructions as Record<string, { canonicalUrl: string }>)[row.slug] ??
      (rebuilt as Record<string, { canonicalUrl: string }>)[row.slug]
    const state =
      row.status === 'unpublished'
        ? 'unpublished'
        : row.status === 'published' && snapshot?.canonicalUrl === row.canonical_url
          ? 'reconstructed'
          : row.state
    if (state === row.state) continue
    effective.set(row.id, state)
    counts[row.state] = Math.max(0, (counts[row.state] ?? 0) - 1)
    counts[state] = (counts[state] ?? 0) + 1
  }
  return {
    counts,
    items: latest.results.map((row) =>
      effective.has(row.id)
        ? {
            ...row,
            state: effective.get(row.id)!,
            originalConversionState: row.state,
            originalFailureCode: row.failureCode,
            failureCode: null,
          }
        : row,
    ),
  }
}
