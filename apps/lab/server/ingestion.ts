import {
  EDITORIAL_SOURCES,
  assertAllowedEditorialArticleUrl,
} from '../ingestion/editorial-sources.ts'
import type { IngestionCandidate, SuggestedTag } from '../ingestion/types'
import { parseCodePenUrl } from '../src/shared/codepenUrl'
import { suggestCandidateCopy } from '../src/shared/candidateCopy'

interface IngestionEnv {
  DB: D1Database
  INGESTION_KEY_ID?: string
  INGESTION_HMAC_SECRET?: string
}

interface BatchBody {
  runId: string
  sourceKey?: 'wsss' | 'spark' | 'freefrontend' | 'animatedweb' | 'codemyui' | 'editorial'
  trigger: 'manual' | 'schedule'
  checkpointBefore: string | null
  items: unknown[]
}

const freeFrontendCategoryByPage: Record<string, string> = {
  'css-gallery': 'FreeFrontend/Gallery',
  'css-animated-backgrounds': 'FreeFrontend/Background',
  'css-card-hover-effects': 'FreeFrontend/Card',
  'css-hero-sections': 'FreeFrontend/Hero',
  'css-carousels': 'FreeFrontend/Slider',
  'css-animations': 'FreeFrontend/Animation',
}

export class IngestionApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

function newId(): string {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
  let time = Date.now()
  let value = ''
  for (let index = 0; index < 10; index += 1) {
    value = alphabet[time % 32] + value
    time = Math.floor(time / 32)
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  for (const byte of bytes) value += alphabet[byte % 32]
  return value
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function sha256(value: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))
}

function timingSafeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false
  let difference = 0
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index)
  }
  return difference === 0
}

export async function ingestionSignature(
  method: string,
  pathname: string,
  timestamp: string,
  requestId: string,
  body: string,
  secret: string,
): Promise<{ signature: string; bodyHash: string }> {
  const bodyHash = await sha256(body)
  const canonical = `${method.toUpperCase()}\n${pathname}\n${timestamp}\n${requestId}\n${bodyHash}`
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return {
    signature: hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(canonical))),
    bodyHash,
  }
}

export async function authenticateIngestion(
  request: Request,
  rawBody: string,
  env: IngestionEnv,
): Promise<string> {
  const keyId = request.headers.get('X-Ingestion-Key-Id') ?? ''
  const timestamp = request.headers.get('X-Ingestion-Timestamp') ?? ''
  const requestId = request.headers.get('X-Ingestion-Request-Id') ?? ''
  const supplied = request.headers.get('X-Ingestion-Signature') ?? ''
  if (!keyId || !timestamp || !requestId || !supplied) {
    throw new IngestionApiError(401, 'INGESTION_AUTH_REQUIRED', '수집 서명 헤더가 필요합니다.')
  }
  if (!env.INGESTION_KEY_ID || !env.INGESTION_HMAC_SECRET || keyId !== env.INGESTION_KEY_ID) {
    throw new IngestionApiError(401, 'INGESTION_AUTH_FAILED', '수집 인증 정보가 올바르지 않습니다.')
  }
  const timestampMs = Date.parse(timestamp)
  if (!Number.isFinite(timestampMs) || Math.abs(Date.now() - timestampMs) > 5 * 60 * 1000) {
    throw new IngestionApiError(
      401,
      'INGESTION_TIMESTAMP_EXPIRED',
      '수집 요청 시간이 허용 범위를 벗어났습니다.',
    )
  }
  const prior = await env.DB.prepare(
    'SELECT request_id FROM ingestion_requests WHERE request_id = ?',
  )
    .bind(requestId)
    .first<{ request_id: string }>()
  if (prior) throw new IngestionApiError(409, 'INGESTION_REPLAYED', '이미 처리한 request ID입니다.')

  const expected = await ingestionSignature(
    request.method,
    new URL(request.url).pathname,
    timestamp,
    requestId,
    rawBody,
    env.INGESTION_HMAC_SECRET,
  )
  if (!timingSafeEqual(expected.signature, supplied.toLowerCase())) {
    throw new IngestionApiError(401, 'INGESTION_AUTH_FAILED', '수집 서명이 일치하지 않습니다.')
  }
  await env.DB.prepare(
    `INSERT INTO ingestion_requests (request_id, key_id, request_timestamp, body_sha256, created_at)
      VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(requestId, keyId, timestamp, expected.bodyHash, new Date().toISOString())
    .run()
  return requestId
}

function parseBatch(rawBody: string): BatchBody {
  if (new TextEncoder().encode(rawBody).byteLength > 256 * 1024) {
    throw new IngestionApiError(413, 'BATCH_TOO_LARGE', '수집 batch 본문이 너무 큽니다.')
  }
  let value: unknown
  try {
    value = JSON.parse(rawBody)
  } catch {
    throw new IngestionApiError(400, 'INVALID_JSON', 'JSON 요청 본문을 확인해주세요.')
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new IngestionApiError(400, 'INVALID_BATCH', '수집 batch 형식이 올바르지 않습니다.')
  }
  const body = value as Partial<BatchBody>
  if (
    typeof body.runId !== 'string' ||
    (body.sourceKey !== undefined &&
      !['wsss', 'spark', 'freefrontend', 'animatedweb', 'codemyui', 'editorial'].includes(
        body.sourceKey,
      )) ||
    (body.sourceKey === 'spark' && !/^spark-/.test(body.runId)) ||
    (body.sourceKey === 'freefrontend' && !/^freefrontend-/.test(body.runId)) ||
    (body.sourceKey === 'animatedweb' && !/^animatedweb-/.test(body.runId)) ||
    (body.sourceKey === 'codemyui' && !/^codemyui-/.test(body.runId)) ||
    (body.sourceKey === 'editorial' && !/^editorial-/.test(body.runId)) ||
    !['manual', 'schedule'].includes(body.trigger ?? '') ||
    !Array.isArray(body.items) ||
    body.items.length > 50
  ) {
    throw new IngestionApiError(400, 'INVALID_BATCH', 'runId, trigger와 0~50개 items가 필요합니다.')
  }
  return body as BatchBody
}

function validEditorialDiscovery(value: Partial<IngestionCandidate>): boolean {
  const match = value.externalId?.match(
    /^editorial:([a-z]+):[a-f0-9]{16}:([A-Za-z0-9_~-]+):([A-Za-z0-9-]+)$/,
  )
  const source = EDITORIAL_SOURCES.find((source) => source.id === match?.[1])
  const pen = parseCodePenUrl(value.source?.canonicalUrl ?? '')
  if (
    !source ||
    !pen ||
    value.discoveredVia?.category !== source.category ||
    pen.creatorSlug.replaceAll('/', '~') !== match?.[2] ||
    pen.penId !== match?.[3]
  )
    return false
  try {
    assertAllowedEditorialArticleUrl(source.id, value.discoveredVia.url)
    return true
  } catch {
    return false
  }
}

function validCandidate(
  item: unknown,
  expectedSourceKey: 'wsss' | 'spark' | 'freefrontend' | 'animatedweb' | 'codemyui' | 'editorial',
): item is IngestionCandidate {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false
  const value = item as Partial<IngestionCandidate>
  const sourceKey = value.discoveredVia?.key
  const freeFrontendPage = value.externalId?.match(/^freefrontend:([^:]+):/i)?.[1] ?? ''
  const sourceValid =
    (sourceKey === 'wsss' &&
      /^wsss:\d+:\d+$/.test(value.externalId ?? '') &&
      /^https:\/\/wsss\.tistory\.com\/\d+$/.test(value.discoveredVia?.url ?? '')) ||
    (sourceKey === 'spark' &&
      /^spark:\d+:[A-Za-z0-9_~-]+:[A-Za-z0-9-]+$/.test(value.externalId ?? '') &&
      /^https:\/\/codepen\.io\/spark\/\d+$/.test(value.discoveredVia?.url ?? '') &&
      value.discoveredVia?.category === 'CodePen/Spark') ||
    (sourceKey === 'freefrontend' &&
      /^freefrontend:css-(?:gallery|animated-backgrounds|card-hover-effects|hero-sections|carousels|animations):[A-Za-z0-9_~-]+:[A-Za-z0-9-]+$/.test(
        value.externalId ?? '',
      ) &&
      /^https:\/\/freefrontend\.com\/(?:code|-\/(?:\d{4}|old))\/[a-z0-9-]+\/$/i.test(
        value.discoveredVia?.url ?? '',
      ) &&
      freeFrontendCategoryByPage[freeFrontendPage] === value.discoveredVia?.category) ||
    (sourceKey === 'animatedweb' &&
      /^animatedweb:[a-z0-9-]+:[A-Za-z0-9_~-]+:[A-Za-z0-9-]+$/.test(value.externalId ?? '') &&
      /^https:\/\/theanimatedweb\.com\/inspiration\/[a-z0-9-]+\/$/.test(
        value.discoveredVia?.url ?? '',
      ) &&
      value.discoveredVia?.category === 'TheAnimatedWeb/CodePen') ||
    (sourceKey === 'codemyui' &&
      /^codemyui:\d+:[A-Za-z0-9_-]+:[A-Za-z0-9]+$/.test(value.externalId ?? '') &&
      /^https:\/\/codemyui\.com\/[a-z0-9-]+\/$/i.test(value.discoveredVia?.url ?? '') &&
      value.discoveredVia?.category === 'CodeMyUI/All') ||
    (sourceKey === 'editorial' && validEditorialDiscovery(value))
  const normalized = parseCodePenUrl(value.source?.canonicalUrl ?? '')
  const canonicalValid =
    normalized?.canonicalUrl === value.source?.canonicalUrl &&
    normalized?.creatorSlug === value.source?.creatorSlug
  return Boolean(
    typeof value.externalId === 'string' &&
    sourceValid &&
    sourceKey === expectedSourceKey &&
    typeof value.discoveredVia?.url === 'string' &&
    typeof value.discoveredVia?.category === 'string' &&
    value.source?.type === 'codepen' &&
    typeof value.source.canonicalUrl === 'string' &&
    canonicalValid &&
    typeof value.source.creatorSlug === 'string' &&
    typeof value.source.title === 'string' &&
    Array.isArray(value.tags),
  )
}

async function knownTags(
  db: D1Database,
  tags: SuggestedTag[],
): Promise<Array<SuggestedTag & { id: string }>> {
  if (!tags.length) return []
  const { results } = await db
    .prepare(
      `SELECT j.key AS position,t.id
     FROM json_each(?) j JOIN tags t ON t.axis=json_extract(j.value,'$.axis')
     AND t.key=json_extract(j.value,'$.key') AND t.active=1 ORDER BY j.key`,
    )
    .bind(JSON.stringify(tags.map(({ axis, key }) => ({ axis, key }))))
    .all<{ position: number; id: string }>()
  return results.map(({ position, id }) => ({ ...tags[position]!, id }))
}

async function addMissingSuggestedTags(
  db: D1Database,
  candidateId: string | null | undefined,
  tags: SuggestedTag[],
): Promise<void> {
  if (!candidateId || tags.length === 0) return
  const candidate = await db
    .prepare('SELECT status FROM candidates WHERE id = ?')
    .bind(candidateId)
    .first<{ status: string }>()
  if (!candidate || !['review', 'analyzing'].includes(candidate.status)) return
  const found = await knownTags(
    db,
    tags.filter((tag) => !tag.confirmed),
  )
  if (found.length === 0) return
  await db.batch(
    found.map((tag) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO candidate_tags (candidate_id, tag_id, source, confidence, confirmed)
           VALUES (?, ?, ?, ?, 0)`,
        )
        .bind(candidateId, tag.id, tag.source, tag.confidence),
    ),
  )
}

async function processItem(
  db: D1Database,
  discoverySourceId: string,
  runId: string,
  requestId: string,
  item: IngestionCandidate,
): Promise<{ externalId: string; result: 'accepted' | 'duplicate'; candidateId?: string }> {
  const now = new Date().toISOString()
  const previousDiscovery = await db
    .prepare(
      `SELECT c.id AS candidate_id
      FROM source_discoveries d
      LEFT JOIN candidates c ON c.source_id = d.source_id
      WHERE d.discovery_source_id = ? AND d.external_id = ?`,
    )
    .bind(discoverySourceId, item.externalId)
    .first<{ candidate_id: string | null }>()
  if (previousDiscovery) {
    if (discoverySourceId === 'discovery-codemyui') {
      await addMissingSuggestedTags(db, previousDiscovery.candidate_id, item.tags)
    }
    await db
      .prepare(
        `INSERT OR IGNORE INTO ingestion_items (
          id, ingestion_run_id, external_id, request_id, source_url, result, candidate_id, created_at
        ) VALUES (?, ?, ?, ?, ?, 'duplicate', ?, ?)`,
      )
      .bind(
        newId(),
        runId,
        item.externalId,
        `${requestId}:${item.externalId}`,
        item.discoveredVia.url,
        previousDiscovery.candidate_id,
        now,
      )
      .run()
    return {
      externalId: item.externalId,
      result: 'duplicate',
      ...(previousDiscovery.candidate_id ? { candidateId: previousDiscovery.candidate_id } : {}),
    }
  }

  const pen = parseCodePenUrl(item.source.canonicalUrl)!
  const creatorUrl = item.source.canonicalUrl.slice(0, -`/pen/${pen.penId}`.length)
  const existing = await db
    .prepare(
      `SELECT id FROM sources WHERE canonical_url = ? UNION ALL SELECT id FROM sources WHERE (
        instr(canonical_url, '/pen/') > 0
        AND lower(substr(canonical_url, 1, instr(canonical_url, '/pen/') - 1)) = lower(?)
        AND substr(canonical_url, instr(canonical_url, '/pen/') + 5) = ?
      ) LIMIT 1`,
    )
    .bind(item.source.canonicalUrl, creatorUrl, pen.penId)
    .first<{ id: string }>()
  if (existing) {
    const candidate = await db
      .prepare('SELECT id FROM candidates WHERE source_id = ?')
      .bind(existing.id)
      .first<{ id: string }>()
    await db.batch([
      db
        .prepare(
          `INSERT OR IGNORE INTO source_discoveries (
          source_id, discovery_source_id, discovered_url, external_id, first_seen_at, last_seen_at
          ) VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(existing.id, discoverySourceId, item.discoveredVia.url, item.externalId, now, now),
      db
        .prepare(
          `INSERT INTO ingestion_items (
          id, ingestion_run_id, external_id, request_id, source_url, result, candidate_id, created_at
        ) VALUES (?, ?, ?, ?, ?, 'duplicate', ?, ?)`,
        )
        .bind(
          newId(),
          runId,
          item.externalId,
          `${requestId}:${item.externalId}`,
          item.discoveredVia.url,
          candidate?.id ?? null,
          now,
        ),
    ])
    return {
      externalId: item.externalId,
      result: 'duplicate',
      ...(candidate ? { candidateId: candidate.id } : {}),
    }
  }

  const sourceId = newId()
  const candidateId = newId()
  const entryId = newId()
  const tags = await knownTags(db, item.tags)
  const copy = suggestCandidateCopy({
    sourceTitle: item.source.title,
    suggestedTitle: item.suggestedTitleKo,
    category: item.discoveredVia.category,
    canonicalUrl: item.source.canonicalUrl,
  })
  const metadata = JSON.stringify({
    ...copy,
    difficulty: 'intermediate',
    featured: false,
    interactionNote: '',
    selfHosting: { required: true, state: 'queued', attempts: 0, updatedAt: now },
  })
  const statements = [
    db
      .prepare(
        `INSERT INTO sources (
        id, type, url, canonical_url, creator_name, license_code, license_evidence_url,
        availability, first_seen_at, created_at, updated_at
      ) VALUES (?, 'codepen', ?, ?, ?, 'MIT', 'https://blog.codepen.io/legal/terms-of-service/',
        'unknown', ?, ?, ?)`,
      )
      .bind(
        sourceId,
        pen.canonicalUrl,
        item.source.canonicalUrl,
        item.source.creatorName || item.source.creatorSlug,
        now,
        now,
        now,
      ),
    db
      .prepare(
        `INSERT INTO source_discoveries (
        source_id, discovery_source_id, discovered_url, external_id, first_seen_at, last_seen_at
        ) VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(sourceId, discoverySourceId, item.discoveredVia.url, item.externalId, now, now),
    db
      .prepare(
        `INSERT INTO candidates (
        id, source_id, status, source_title, source_category, metadata_json,
        deduplication_key, confidence, priority_score, created_at, updated_at
      ) VALUES (?, ?, 'analyzing', ?, ?, ?, ?, ?, 50, ?, ?)`,
      )
      .bind(
        candidateId,
        sourceId,
        item.source.title,
        item.discoveredVia.category,
        metadata,
        `codepen:${pen.penKey}`,
        item.tags.length ? 0.8 : 0.5,
        now,
        now,
      ),
    ...tags.map((tag) =>
      db
        .prepare(
          `INSERT INTO candidate_tags (candidate_id, tag_id, source, confidence, confirmed)
        VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(candidateId, tag.id, tag.source, tag.confidence, tag.confirmed ? 1 : 0),
    ),
    db
      .prepare(
        `INSERT INTO animation_entries (
          id, candidate_id, source_id, slug, title, original_title, summary, search_text,
          content_origin, preview_kind, status, difficulty, featured, runtime_verified,
          published_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'original-pen', 'codepen', 'draft',
          'intermediate', 0, 0, NULL, ?, ?)`,
      )
      .bind(
        entryId,
        candidateId,
        sourceId,
        `pen-${candidateId.toLowerCase()}`,
        copy.publicTitle,
        item.source.title,
        copy.summary,
        `${copy.publicTitle} ${item.source.title} ${copy.summary} ${item.discoveredVia.category}`.toLowerCase(),
        now,
        now,
      ),
    db
      .prepare(
        `INSERT INTO codepen_refs (
          id, animation_entry_id, pen_key, pen_id, creator_slug, canonical_url, embed_url,
          theme_id, default_tab, active, last_verified_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'light', 'result', 1, '1970-01-01T00:00:00.000Z')`,
      )
      .bind(
        newId(),
        entryId,
        pen.penKey,
        pen.penId,
        pen.creatorSlug,
        pen.canonicalUrl,
        `https://codepen.io/${pen.creatorSlug}/embed/${pen.penId}?default-tab=result&theme-id=light`,
      ),
    db
      .prepare(
        `INSERT INTO entry_tags (animation_entry_id, tag_id, source, confidence, confirmed)
         SELECT ?, tag_id, source, confidence, confirmed FROM candidate_tags WHERE candidate_id = ?`,
      )
      .bind(entryId, candidateId),
    db
      .prepare(
        `INSERT INTO ingestion_items (
        id, ingestion_run_id, external_id, request_id, source_url, result, candidate_id, created_at
      ) VALUES (?, ?, ?, ?, ?, 'accepted', ?, ?)`,
      )
      .bind(
        newId(),
        runId,
        item.externalId,
        `${requestId}:${item.externalId}`,
        item.discoveredVia.url,
        candidateId,
        now,
      ),
  ]
  await db.batch(statements)
  return { externalId: item.externalId, result: 'accepted', candidateId }
}

function failedItemIdentity(
  item: unknown,
  index: number,
): { externalId: string; sourceUrl: string } {
  if (item && typeof item === 'object') {
    const value = item as { externalId?: unknown; discoveredVia?: { url?: unknown } }
    return {
      externalId: typeof value.externalId === 'string' ? value.externalId : `invalid:${index}`,
      sourceUrl: typeof value.discoveredVia?.url === 'string' ? value.discoveredVia.url : 'invalid',
    }
  }
  return { externalId: `invalid:${index}`, sourceUrl: 'invalid' }
}

async function recordFailedItem(
  db: D1Database,
  runId: string,
  requestId: string,
  identity: { externalId: string; sourceUrl: string },
  failureCode: string,
  index: number,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO ingestion_items (
        id, ingestion_run_id, external_id, request_id, source_url, result, failure_code, created_at
      ) VALUES (?, ?, ?, ?, ?, 'failed', ?, ?)`,
    )
    .bind(
      newId(),
      runId,
      identity.externalId,
      `${requestId}:failed:${index}`,
      identity.sourceUrl,
      failureCode,
      new Date().toISOString(),
    )
    .run()
}
export async function handleIngestionBatch(
  rawBody: string,
  requestId: string,
  env: IngestionEnv,
): Promise<{ accepted: number; duplicates: number; failed: number; items: unknown[] }> {
  const body = parseBatch(rawBody)
  const sourceKey = body.sourceKey ?? 'wsss'
  const discoverySourceId = `discovery-${sourceKey}`
  const now = new Date().toISOString()
  if (sourceKey === 'spark') {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO discovery_sources (id, key, name, base_url, active, config_json)
       VALUES ('discovery-spark', 'spark', 'CodePen Spark', 'https://codepen.io/spark/feed/', 1, '{}')`,
    ).run()
  } else if (sourceKey === 'freefrontend') {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO discovery_sources (id, key, name, base_url, active, config_json)
       VALUES ('discovery-freefrontend', 'freefrontend', 'FreeFrontend', 'https://freefrontend.com/', 1, '{}')`,
    ).run()
  } else if (sourceKey === 'animatedweb') {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO discovery_sources (id, key, name, base_url, active, config_json)
       VALUES ('discovery-animatedweb', 'animatedweb', 'The Animated Web', 'https://theanimatedweb.com/collection/codepen/', 1, '{}')`,
    ).run()
  } else if (sourceKey === 'codemyui') {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO discovery_sources (id, key, name, base_url, active, config_json)
       VALUES ('discovery-codemyui', 'codemyui', 'CodeMyUI', 'https://codemyui.com/wp-json/wp/v2/posts', 1, '{}')`,
    ).run()
  }
  if (sourceKey === 'editorial') {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO discovery_sources (id, key, name, base_url, active, config_json)
       VALUES ('discovery-editorial', 'editorial', 'Editorial RSS', 'https://blog.codepen.io/feed/', 1, '{}')`,
    ).run()
  }
  await env.DB.prepare(
    `INSERT OR IGNORE INTO ingestion_runs (
        id, discovery_source_id, status, trigger, checkpoint_before, started_at
      ) VALUES (?, ?, 'running', ?, ?, ?)`,
  )
    .bind(body.runId, discoverySourceId, body.trigger, body.checkpointBefore, now)
    .run()

  const items: Array<Record<string, unknown>> = []
  let accepted = 0
  let duplicates = 0
  let failed = 0
  for (const [index, item] of body.items.entries()) {
    if (!validCandidate(item, sourceKey)) {
      failed += 1
      const identity = failedItemIdentity(item, index)
      await recordFailedItem(env.DB, body.runId, requestId, identity, 'INVALID_ITEM', index)
      items.push({ externalId: identity.externalId, result: 'failed', failureCode: 'INVALID_ITEM' })
      continue
    }
    try {
      const result = await processItem(env.DB, discoverySourceId, body.runId, requestId, item)
      items.push(result)
      if (result.result === 'accepted') accepted += 1
      else duplicates += 1
    } catch {
      failed += 1
      const identity = { externalId: item.externalId, sourceUrl: item.discoveredVia.url }
      await recordFailedItem(env.DB, body.runId, requestId, identity, 'ITEM_WRITE_FAILED', index)
      items.push({
        externalId: item.externalId,
        result: 'failed',
        failureCode: 'ITEM_WRITE_FAILED',
      })
    }
  }
  return { accepted, duplicates, failed, items }
}

export async function completeIngestionRun(
  rawBody: string,
  runId: string,
  env: IngestionEnv,
): Promise<void> {
  let body: { checkpointAfter?: unknown; sourceInvalidPostIds?: unknown; sourceFailures?: unknown }
  try {
    body = JSON.parse(rawBody) as {
      checkpointAfter?: unknown
      sourceInvalidPostIds?: unknown
      sourceFailures?: unknown
    }
  } catch {
    throw new IngestionApiError(400, 'INVALID_JSON', 'JSON 요청 본문을 확인해주세요.')
  }
  const invalidPostIds = body.sourceInvalidPostIds ?? []
  if (
    !Array.isArray(invalidPostIds) ||
    invalidPostIds.length > 50 ||
    invalidPostIds.some((id) => !Number.isSafeInteger(id) || id < 1) ||
    new Set(invalidPostIds).size !== invalidPostIds.length
  ) {
    throw new IngestionApiError(400, 'INVALID_SOURCE_FAILURES', '출처 파싱 실패 ID를 확인해주세요.')
  }
  const run = await env.DB.prepare(
    'SELECT id, discovery_source_id FROM ingestion_runs WHERE id = ?',
  )
    .bind(runId)
    .first<{ id: string; discovery_source_id: string }>()
  if (!run)
    throw new IngestionApiError(404, 'INGESTION_RUN_NOT_FOUND', '수집 실행을 찾을 수 없습니다.')
  if (invalidPostIds.length > 0 && run.discovery_source_id !== 'discovery-codemyui') {
    throw new IngestionApiError(
      400,
      'INVALID_SOURCE_FAILURES',
      'CodeMyUI 실패 ID만 기록할 수 있습니다.',
    )
  }
  const sourceFailures = body.sourceFailures ?? []
  if (
    !Array.isArray(sourceFailures) ||
    sourceFailures.length > 8 ||
    (sourceFailures.length > 0 && run.discovery_source_id !== 'discovery-editorial')
  )
    throw new IngestionApiError(
      400,
      'INVALID_SOURCE_FAILURES',
      'RSS 기사 실패 목록을 확인해주세요.',
    )
  const category = (body.checkpointAfter as { category?: unknown } | undefined)?.category
  const editorialSource = EDITORIAL_SOURCES.find((source) => source.category === category)
  for (const failure of sourceFailures) {
    if (
      !editorialSource ||
      !failure ||
      typeof failure.url !== 'string' ||
      typeof failure.code !== 'string' ||
      !/^[A-Z][A-Z0-9_]{1,80}$/.test(failure.code)
    )
      throw new IngestionApiError(
        400,
        'INVALID_SOURCE_FAILURES',
        'RSS 기사 실패 정보가 잘못됐습니다.',
      )
    try {
      assertAllowedEditorialArticleUrl(editorialSource.id, failure.url)
    } catch {
      throw new IngestionApiError(
        400,
        'INVALID_SOURCE_FAILURES',
        '허용된 RSS 기사만 실패로 기록합니다.',
      )
    }
  }
  if (new Set(sourceFailures.map((failure) => failure.url)).size !== sourceFailures.length)
    throw new IngestionApiError(400, 'INVALID_SOURCE_FAILURES', 'RSS 기사 실패 URL이 중복됐습니다.')
  const counts = await env.DB.prepare(
    `SELECT
        SUM(CASE WHEN result = 'accepted' THEN 1 ELSE 0 END) AS accepted,
        SUM(CASE WHEN result = 'duplicate' THEN 1 ELSE 0 END) AS duplicates,
        SUM(CASE WHEN result = 'failed' THEN 1 ELSE 0 END) AS failed,
        COUNT(*) AS discovered
      FROM ingestion_items WHERE ingestion_run_id = ?`,
  )
    .bind(runId)
    .first<{
      accepted: number | null
      duplicates: number | null
      failed: number | null
      discovered: number
    }>()
  if (!counts)
    throw new IngestionApiError(404, 'INGESTION_RUN_NOT_FOUND', '수집 실행을 찾을 수 없습니다.')
  const accepted = counts.accepted ?? 0
  const duplicates = counts.duplicates ?? 0
  const failed = (counts.failed ?? 0) + invalidPostIds.length + sourceFailures.length
  const status = failed > 0 ? (accepted + duplicates > 0 ? 'partial' : 'failed') : 'success'
  await env.DB.prepare(
    `UPDATE ingestion_runs SET status = ?, checkpoint_after = ?, discovered_count = ?,
        accepted_count = ?, duplicate_count = ?, failed_count = ?, failure_code = ?,
        failure_detail = ?, finished_at = ? WHERE id = ?`,
  )
    .bind(
      status,
      JSON.stringify(body.checkpointAfter ?? null),
      counts.discovered + invalidPostIds.length + sourceFailures.length,
      accepted,
      duplicates,
      failed,
      invalidPostIds.length
        ? 'SOURCE_ITEM_PARSE_FAILED'
        : sourceFailures.length
          ? 'SOURCE_ARTICLE_FAILED'
          : null,
      invalidPostIds.length
        ? `CodeMyUI post IDs: ${invalidPostIds.join(',')}`
        : sourceFailures.length
          ? JSON.stringify({ sourceFailures })
          : null,
      new Date().toISOString(),
      runId,
    )
    .run()
}

export async function readIngestionCheckpoint(
  rawBody: string,
  env: IngestionEnv,
): Promise<unknown | null> {
  let category: unknown
  let sourceKey: unknown
  try {
    const body = JSON.parse(rawBody) as { category?: unknown; sourceKey?: unknown }
    category = body.category
    sourceKey = body.sourceKey ?? 'wsss'
  } catch {
    throw new IngestionApiError(400, 'INVALID_JSON', 'JSON 요청 본문을 확인해주세요.')
  }
  if (
    (sourceKey !== 'wsss' &&
      sourceKey !== 'spark' &&
      sourceKey !== 'freefrontend' &&
      sourceKey !== 'animatedweb' &&
      sourceKey !== 'codemyui' &&
      sourceKey !== 'editorial') ||
    typeof category !== 'string' ||
    category.length > 100 ||
    (sourceKey === 'editorial' &&
      !EDITORIAL_SOURCES.some((source) => source.category === category)) ||
    category.includes('..') ||
    !/^[\p{L}\p{N}][\p{L}\p{N} .-]*(?:\/[\p{L}\p{N}][\p{L}\p{N} .-]*)+$/u.test(category)
  ) {
    throw new IngestionApiError(400, 'INVALID_CATEGORY', '수집 카테고리를 확인해주세요.')
  }
  const row = await env.DB.prepare(
    `SELECT checkpoint_after, failure_code, failure_detail FROM ingestion_runs
     WHERE discovery_source_id = ?
       AND status IN ('success', 'partial')
       AND json_extract(
         CASE WHEN json_valid(checkpoint_after) THEN checkpoint_after ELSE '{}' END,
         '$.category'
       ) = ?
     ORDER BY finished_at DESC, id DESC LIMIT 1`,
  )
    .bind(`discovery-${sourceKey}`, category)
    .first<{
      checkpoint_after: string
      failure_code: string | null
      failure_detail: string | null
    }>()
  if (!row) return null
  const checkpoint = JSON.parse(row.checkpoint_after) as Record<string, unknown>
  if (sourceKey === 'codemyui' && row.failure_code === 'SOURCE_ITEM_PARSE_FAILED') {
    const ids = row.failure_detail?.match(/^CodeMyUI post IDs: ([\d,]+)$/)?.[1]
    if (ids) {
      checkpoint.knownInvalidPostIds = [
        ...new Set([
          ...((checkpoint.knownInvalidPostIds as number[] | undefined) ?? []),
          ...ids.split(',').map(Number),
        ]),
      ]
    }
  }
  return checkpoint
}
