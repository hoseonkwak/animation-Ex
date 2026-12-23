import { invalidateCatalog } from './catalogMetrics'
import {
  classifyCode,
  codeTechnologyOptions,
  sectionLabels,
  codeClassificationVersion,
  isGenericExampleTitle,
  isCodeClassificationFile,
  type CodeClassification,
} from '../src/shared/codeClassification'
import { internalCodeFiles } from './internalPreview'
import { fetchRuntimeAsset } from './runtimeAssetFetch'
import { IngestionApiError } from './ingestion'
import { applyReviewedReconstructionMetadata } from './reviewedCodeMetadata'
import catalog from './reviewedCatalogMetadata.json'

type Review = {
  version: string
  section?: string
  technology?: string
  from?: string
  title?: string
}
const reviewPolicy = 'catalog-review-2026-12-22'
function matchReview(slug: string, version: string) {
  const record = (catalog as Record<string, Review>)[slug]
  return record?.version === version ? record : undefined
}

export interface ClassifiedSource {
  path: string
  text: string
}
const maxText = 131072
export function classificationPaths(files: string[]): string[] {
  return files
    .filter(isCodeClassificationFile)
    .sort((a, b) => Number(b === '/index.html') - Number(a === '/index.html') || a.localeCompare(b))
    .slice(0, 5)
}
export function classificationSource(path: string, text: string): ClassifiedSource | null {
  if (!isCodeClassificationFile(path)) return null
  return {
    path,
    text:
      text.length <= maxText
        ? text
        : text.slice(0, maxText / 2 - 16) + '\n/* sampled */\n' + text.slice(-maxText / 2),
  }
}

export function classificationTagStatements(
  db: D1Database,
  entryId: string,
  candidateId: string,
  metadata: string,
  classification: CodeClassification,
): D1PreparedStatement[] {
  const statements: D1PreparedStatement[] = []
  const guard = `EXISTS(SELECT 1 FROM candidates c JOIN animation_entries e ON e.candidate_id=c.id AND e.source_id=c.source_id WHERE c.id=? AND c.metadata_json=? AND e.id=? AND e.status='published')`
  for (const tag of classification.tags) {
    statements.push(
      db
        .prepare(`INSERT OR IGNORE INTO tags(id,axis,key,label_ko,label_en) VALUES(?,?,?,?,?)`)
        .bind(`tag-${tag.axis}-${tag.key}`, tag.axis, tag.key, tag.label, tag.label),
    )
    for (const [table, idColumn, target] of [
      ['entry_tags', 'animation_entry_id', entryId],
      ['candidate_tags', 'candidate_id', candidateId],
    ] as const) {
      statements.push(
        db
          .prepare(
            `INSERT OR IGNORE INTO ${table}(${idColumn},tag_id,source,confidence,confirmed)
        SELECT ?,t.id,'inferred',0.9,0 FROM tags t WHERE t.axis=? AND t.key=? AND t.active=1 AND ${guard}
        AND (t.axis<>'section' OR t.key<>'hero' OR NOT EXISTS(SELECT 1 FROM review_decisions WHERE target_type='entry' AND target_id=? AND reason_code='hero-excluded'))
        AND (?<>'section' OR NOT EXISTS(SELECT 1 FROM ${table} previous JOIN tags pt ON pt.id=previous.tag_id WHERE previous.${idColumn}=? AND pt.axis='section' AND (previous.source='admin' OR previous.confirmed=1)))`,
          )
          .bind(
            target,
            tag.axis,
            tag.key,
            candidateId,
            metadata,
            entryId,
            entryId,
            tag.axis,
            target,
          ),
      )
    }
  }
  return statements
}

interface Entry {
  id: string
  candidate_id: string
  source_id: string
  slug: string
  title: string
  version: number
  metadata_json: string
  canonical_url: string
}
function alreadyClassified(
  previous: { classifier?: string; version?: string; reviewPolicy?: string } | undefined,
  version: string,
  title: string,
  slug: string,
) {
  if (matchReview(slug, version) && previous?.reviewPolicy !== reviewPolicy) return false
  // v2 changes only default-title detection; v1's structure tags remain valid.
  // Do not rewrite thousands of meaningful titles just to bump this policy.
  return (
    previous?.version === version &&
    (previous.classifier === codeClassificationVersion ||
      (codeClassificationVersion === 'code-structure-v2' &&
        previous.classifier === 'code-structure-v1' &&
        !isGenericExampleTitle(title)))
  )
}
export async function listCodeMetadataQueue(raw: string, env: { DB: D1Database }) {
  let input: { after?: unknown }
  try {
    input = JSON.parse(raw)
  } catch {
    throw new IngestionApiError(400, 'INVALID_CODE_METADATA_REQUEST', 'JSON 본문이 필요합니다.')
  }
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).some((key) => key !== 'after') ||
    (input.after !== undefined &&
      (typeof input.after !== 'string' || !/^[a-z0-9-]{1,120}$/.test(input.after)))
  )
    throw new IngestionApiError(
      400,
      'INVALID_CODE_METADATA_CURSOR',
      '분류 대기열 cursor가 올바르지 않습니다.',
    )
  const rows = await env.DB.prepare(
    `SELECT e.slug,e.title,s.canonical_url,c.metadata_json FROM animation_entries e
    JOIN candidates c ON c.id=e.candidate_id AND c.source_id=e.source_id JOIN sources s ON s.id=e.source_id
    JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.canonical_url=s.canonical_url AND p.active=1
    WHERE e.status='published' AND c.status IN ('approved','review','analyzing') AND e.slug>? ORDER BY e.slug LIMIT 200`,
  )
    .bind(input.after ?? '')
    .all<{ slug: string; title: string; canonical_url: string; metadata_json: string }>()
  const items: Array<{ slug: string }> = []
  let withoutInternalCode = 0
  for (const row of rows.results) {
    const root = JSON.parse(row.metadata_json) as Record<string, unknown>
    const hosting = root.selfHosting as { state?: string; version?: string } | undefined
    if (hosting && ['leased', 'ready'].includes(hosting.state ?? '')) continue
    const snapshot = internalCodeFiles(
      row.slug,
      row.canonical_url,
      hosting?.state === 'published' ? hosting.version : null,
    )
    if (!snapshot) {
      withoutInternalCode++
      continue
    }
    const previous = root.codeClassification as
      { classifier?: string; version?: string } | undefined
    if (!alreadyClassified(previous, snapshot.version, row.title, row.slug))
      items.push({ slug: row.slug })
  }
  return {
    items,
    withoutInternalCode,
    nextCursor: rows.results.length === 200 ? rows.results.at(-1)!.slug : null,
  }
}

export async function enrichPublishedCodeMetadata(
  raw: string,
  env: { DB: D1Database; ASSETS: Fetcher },
) {
  let body: { slug?: unknown }
  try {
    body = JSON.parse(raw)
  } catch {
    throw new IngestionApiError(400, 'INVALID_CODE_METADATA_REQUEST', 'JSON 본문이 필요합니다.')
  }
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => key !== 'slug') ||
    typeof body.slug !== 'string' ||
    !/^[a-z0-9-]{1,120}$/.test(body.slug)
  )
    throw new IngestionApiError(400, 'INVALID_CODE_METADATA_SLUG', '예제 slug가 필요합니다.')
  const row = await env.DB.prepare(
    `SELECT e.id,e.candidate_id,e.source_id,e.slug,e.title,c.version,c.metadata_json,s.canonical_url
    FROM animation_entries e JOIN candidates c ON c.id=e.candidate_id AND c.source_id=e.source_id JOIN sources s ON s.id=e.source_id
    JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.canonical_url=s.canonical_url AND p.active=1
    WHERE e.slug=? AND e.status='published' AND c.status IN ('approved','review','analyzing')`,
  )
    .bind(body.slug)
    .first<Entry>()
  if (!row)
    throw new IngestionApiError(
      404,
      'CODE_METADATA_ENTRY_UNAVAILABLE',
      '공개 예제를 찾을 수 없습니다.',
    )
  const root = JSON.parse(row.metadata_json) as Record<string, unknown>
  const hosting = root.selfHosting as { state?: string; version?: string } | undefined
  if (hosting && ['leased', 'ready'].includes(hosting.state ?? ''))
    throw new IngestionApiError(
      409,
      'CODE_METADATA_CONVERSION_BUSY',
      '자체 실행 전환 중인 항목은 다음에 보강합니다.',
    )
  const snapshot = internalCodeFiles(
    row.slug,
    row.canonical_url,
    hosting?.state === 'published' ? hosting.version : null,
  )
  if (!snapshot)
    throw new IngestionApiError(
      409,
      'CODE_METADATA_INTERNAL_SOURCE_REQUIRED',
      '확보된 자체 실행 코드가 필요합니다.',
    )
  const previous = root.codeClassification as { classifier?: string; version?: string } | undefined
  if (alreadyClassified(previous, snapshot.version, row.title, row.slug))
    return { slug: row.slug, changed: false, reason: 'ALREADY_CLASSIFIED' }
  const sourceFiles = classificationPaths(snapshot.files)
  const files: ClassifiedSource[] = []
  for (const file of sourceFiles) {
    const response = await fetchRuntimeAsset(
      env.ASSETS,
      new Request(`https://code-metadata.invalid/runtime/${row.slug}/${snapshot.version}${file}`, {
        redirect: 'manual',
      }),
    )
    if (!response.ok)
      throw new IngestionApiError(
        409,
        'CODE_METADATA_SOURCE_UNAVAILABLE',
        '배포된 코드를 읽지 못했습니다.',
      )
    const source = classificationSource(file, await response.text())
    if (source) files.push(source)
  }
  const classification = applyReviewedReconstructionMetadata(classifyCode(files), {
    slug: row.slug,
    canonicalUrl: row.canonical_url,
    version: snapshot.version,
  })
  const review = matchReview(row.slug, snapshot.version)
  if (review) {
    classification.basis = 'source-bound-reviewed-code'
    classification.tags = classification.tags.filter((t) => t.axis !== 'section')
    if (review.section) {
      classification.tags.push({
        axis: 'section',
        key: review.section,
        label: sectionLabels[review.section]!,
        evidence: reviewPolicy,
      })
      classification.section = review.section
      classification.unresolvedReason = null
    } else {
      classification.section = null
      classification.unresolvedReason = null
    }
    const tech = codeTechnologyOptions.find((t) => t.key === review.technology)
    if (tech && !classification.tags.some((t) => t.axis === 'technology' && t.key === tech.key))
      classification.tags.push({ axis: 'technology', ...tech, evidence: reviewPolicy })
    if (review.title && row.title === review.from) classification.suggestedTitle = review.title
  }
  const title =
    (review?.from ? review.from === row.title : isGenericExampleTitle(row.title)) &&
    classification.suggestedTitle
      ? classification.suggestedTitle
      : row.title
  const now = new Date().toISOString()
  const metadata = JSON.stringify({
    ...root,
    codeClassification: {
      ...classification,
      ...(review ? { reviewPolicy } : {}),
      version: snapshot.version,
      inspectedFiles: files.map((f) => f.path),
      maxCharactersPerFile: maxText,
      titleChanged: title !== row.title,
      previousTitle: title !== row.title ? row.title : null,
      checkedAt: now,
    },
    ...(hosting?.state === 'published'
      ? { selfHosting: { ...hosting, candidateVersion: row.version + 1 } }
      : {}),
  })
  await env.DB.batch([
    invalidateCatalog(env.DB),
    env.DB.prepare(
      `UPDATE candidates SET metadata_json=?,version=version+1,updated_at=? WHERE id=? AND version=? AND metadata_json=? AND EXISTS(SELECT 1 FROM animation_entries e JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.active=1 WHERE e.id=? AND e.status='published' AND e.title=? AND p.canonical_url=?)`,
    ).bind(
      metadata,
      now,
      row.candidate_id,
      row.version,
      row.metadata_json,
      row.id,
      row.title,
      row.canonical_url,
    ),
    env.DB.prepare(
      `UPDATE animation_entries SET original_title=CASE WHEN title<>? THEN COALESCE(original_title,title) ELSE original_title END,title=?,search_text=CASE WHEN title<>? THEN search_text||' '||? ELSE search_text END,updated_at=? WHERE id=? AND title=? AND status='published' AND EXISTS(SELECT 1 FROM candidates c WHERE c.id=? AND c.metadata_json=?)`,
    ).bind(title, title, title, title, now, row.id, row.title, row.candidate_id, metadata),
    ...classificationTagStatements(env.DB, row.id, row.candidate_id, metadata, classification),
    ...(review?.section === 'hero'
      ? [
          env.DB.prepare(
            `UPDATE entry_tags SET confirmed=1,confidence=1
        WHERE animation_entry_id=? AND source='inferred' AND confirmed=0
        AND tag_id=(SELECT id FROM tags WHERE axis='section' AND key='hero' AND active=1)
        AND EXISTS(SELECT 1 FROM candidates c JOIN animation_entries e ON c.id=e.candidate_id
            WHERE c.id=? AND c.metadata_json=? AND e.id=? AND e.status='published' AND e.runtime_verified=1)
        AND NOT EXISTS(SELECT 1 FROM review_decisions WHERE target_type='entry' AND target_id=? AND reason_code IN ('hero-confirmed','hero-excluded'))
        AND NOT EXISTS(SELECT 1 FROM entry_tags et JOIN tags t ON t.id=et.tag_id
            WHERE et.animation_entry_id=? AND t.axis='section' AND (et.source='admin' OR et.confirmed=1))`,
          ).bind(row.id, row.candidate_id, metadata, row.id, row.id, row.id),
        ]
      : []),
  ])
  const after = await env.DB.prepare('SELECT metadata_json FROM candidates WHERE id=?')
    .bind(row.candidate_id)
    .first<{ metadata_json: string }>()
  if (after?.metadata_json !== metadata)
    throw new IngestionApiError(
      409,
      'CODE_METADATA_CAS_CONFLICT',
      '검사 중 변경된 예제를 덮어쓰지 않았습니다.',
    )
  return {
    slug: row.slug,
    changed: true,
    section: classification.section,
    titleChanged: title !== row.title,
    title,
    tags: classification.tags.map(({ axis, key }) => ({ axis, key })),
    unresolvedReason: classification.unresolvedReason,
  }
}
