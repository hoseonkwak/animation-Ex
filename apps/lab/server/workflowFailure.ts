import { IngestionApiError } from './ingestion'

const sources = {
  wsss: ['WSSS', 'https://wsss.tistory.com/'],
  spark: ['CodePen Spark', 'https://codepen.io/spark/feed/'],
  animatedweb: ['The Animated Web', 'https://theanimatedweb.com/collection/codepen/'],
  freefrontend: ['FreeFrontend', 'https://freefrontend.com/'],
  codemyui: ['CodeMyUI', 'https://codemyui.com/wp-json/wp/v2/posts'],
  editorial: ['Editorial RSS', 'https://blog.codepen.io/feed/'],
} as const

function invalid(): never {
  throw new IngestionApiError(400, 'INVALID_WORKFLOW_FAILURE', '워크플로 종료 정보를 확인해주세요.')
}
function utc(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value) ||
    !Number.isFinite(Date.parse(value))
  )
    invalid()
  const iso = new Date(value).toISOString()
  if (iso !== value && iso.replace('.000Z', 'Z') !== value) invalid()
  return iso
}
export async function recordWorkflowFailure(raw: string, db: D1Database) {
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    invalid()
  }
  if (!body || typeof body !== 'object' || Object.keys(body).length !== 7) invalid()
  const { sourceKey, runId, runAttempt, trigger, startedAt, finishedAt, conclusion } =
    body as Record<string, unknown>
  if (
    typeof sourceKey !== 'string' ||
    !Object.hasOwn(sources, sourceKey) ||
    typeof runId !== 'number' ||
    !Number.isSafeInteger(runId) ||
    runId < 1 ||
    typeof runAttempt !== 'number' ||
    !Number.isSafeInteger(runAttempt) ||
    runAttempt < 1 ||
    (trigger !== 'schedule' && trigger !== 'manual') ||
    (conclusion !== 'failure' && conclusion !== 'cancelled')
  )
    invalid()
  const start = utc(startedAt),
    finish = utc(finishedAt)
  if (finish < start || Date.parse(finish) > Date.now() + 300000) invalid()
  const [name, url] = sources[sourceKey as keyof typeof sources]
  const sourceId = 'discovery-' + sourceKey,
    id = 'gha-' + runId + '-' + runAttempt
  const code = conclusion === 'failure' ? 'WORKFLOW_FAILED' : 'WORKFLOW_CANCELLED'
  await db.batch([
    db
      .prepare(
        "INSERT OR IGNORE INTO discovery_sources(id,key,name,base_url,active,config_json) VALUES(?,?,?,?,1,'{}')",
      )
      .bind(sourceId, sourceKey, name, url),
    db
      .prepare(
        "INSERT OR IGNORE INTO ingestion_runs(id,discovery_source_id,status,trigger,started_at,finished_at,failure_code) VALUES(?,?,'failed',?,?,?,?)",
      )
      .bind(id, sourceId, trigger, start, finish, code),
  ])
  const stored = await db
    .prepare(
      "SELECT id FROM ingestion_runs WHERE id=? AND discovery_source_id=? AND status='failed' AND trigger=? AND started_at=? AND finished_at=? AND failure_code=?",
    )
    .bind(id, sourceId, trigger, start, finish, code)
    .first()
  if (!stored)
    throw new IngestionApiError(
      409,
      'WORKFLOW_FAILURE_CONFLICT',
      '같은 실행 정보가 일치하지 않습니다.',
    )
  return { id }
}
