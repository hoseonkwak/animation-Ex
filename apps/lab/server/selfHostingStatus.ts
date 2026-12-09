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
  return {
    counts: Object.fromEntries(states.results.map((row) => [row.state, row.count])),
    items: latest.results,
  }
}
