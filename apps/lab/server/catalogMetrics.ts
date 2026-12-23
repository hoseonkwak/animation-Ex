const metric = 'catalog-v1'

// The write and the invalidation share the caller's D1 transaction. A burst of
// publications clears the snapshot once, without rebuilding after each item.
export function invalidateCatalog(db: D1Database) {
  return db
    .prepare("DELETE FROM daily_metrics WHERE metric_date=date('now') AND metric_key=?")
    .bind(metric)
}

interface MetricRow {
  kind: string
  key: string
  label_ko: string
  count: number
}

// Only the first writer after invalidation ranks the active section tags.
// Keep entries with no section. Multi-section counts include every eligible tag.
const fill = `INSERT OR IGNORE INTO daily_metrics(metric_date,metric_key,dimension_key,count)
WITH needed AS MATERIALIZED (
  SELECT 1 WHERE NOT EXISTS (
    SELECT 1 FROM daily_metrics WHERE metric_date=date('now') AND metric_key=?1 AND dimension_key='ready'
  )
), eligible AS MATERIALIZED (
  SELECT et.animation_entry_id id, t.key, et.confirmed, et.confidence
  FROM needed CROSS JOIN tags t CROSS JOIN entry_tags et
  WHERE t.axis='section' AND t.active=1 AND et.tag_id=t.id
    AND (t.key <> 'hero' OR et.confirmed=1)
), ranked AS MATERIALIZED (
  SELECT e.preview_kind, a.key,
    row_number() OVER (PARTITION BY e.id ORDER BY a.confirmed DESC,a.confidence DESC,a.key) AS pos
  FROM needed CROSS JOIN animation_entries e
  JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.active=1
  LEFT JOIN eligible a ON a.id=e.id
  WHERE e.status='published'
)
SELECT date('now'),?1,'category:'||coalesce(key,'unclassified'),count(*)
  FROM ranked WHERE pos=1 AND preview_kind='codepen' GROUP BY key
UNION ALL SELECT date('now'),?1,'section:'||key,count(*) FROM ranked WHERE key IS NOT NULL GROUP BY key
UNION ALL SELECT date('now'),?1,'ready',1 FROM needed`

const read = `SELECT substr(m.dimension_key,1,instr(m.dimension_key,':')-1) kind,
  substr(m.dimension_key,instr(m.dimension_key,':')+1) AS key,
  coalesce(t.label_ko,'미분류') label_ko, m.count
  FROM daily_metrics m LEFT JOIN tags t ON t.axis='section'
    AND t.key=substr(m.dimension_key,instr(m.dimension_key,':')+1)
  WHERE m.metric_date=date('now') AND m.metric_key=?
  ORDER BY (m.dimension_key='category:unclassified'), m.count DESC,label_ko`

export async function catalogMetrics(db: D1Database) {
  const query = db.prepare(read).bind(metric)
  for (let attempt = 0; attempt < 3; attempt++) {
    const { results } = await query.all<MetricRow>()
    if (results.some((row) => row.key === 'ready' && !row.kind))
      return {
        categories: results.filter((row) => row.kind === 'category'),
        sections: results.filter((row) => row.kind === 'section'),
      }
    if (attempt < 2) await db.prepare(fill).bind(metric).run()
  }
  throw new Error('CATALOG_SNAPSHOT_UNAVAILABLE')
}
