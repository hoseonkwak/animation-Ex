// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { DatabaseSync } from 'node:sqlite'

import { ingestionSignature } from '../../server/ingestion'
import worker from '../../server/index'
import { parseWsssList } from '../../ingestion/parser.ts'
import { buildCandidates } from '../../ingestion/pipeline.ts'
import { buildSparkCandidates, parseSparkFeed } from '../../ingestion/spark.ts'
import { FREEFRONTEND_PAGES, parseFreeFrontendPage } from '../../ingestion/freefrontend.ts'
import { parseAnimatedWebPage } from '../../ingestion/animatedweb.ts'
import { parseCodeMyUiPosts } from '../../ingestion/codemyui.ts'
import { createMigratedDatabase } from '../contracts/database'

let sqlite: DatabaseSync
let database: D1Database
const secret = 'contract-secret'
const context = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext
const env = () => ({
  DB: database,
  INGESTION_KEY_ID: 'contract-key',
  INGESTION_HMAC_SECRET: secret,
  LOCAL_ADMIN_SIMULATION: 'true',
})
const fixture = (name: string) => readFileSync(path.resolve('fixtures/wsss', name), 'utf8')

function fixtureItems() {
  const categoryUrl = 'https://wsss.tistory.com/category/Animation/GSAP'
  const posts = parseWsssList(fixture('category-gsap.html'), categoryUrl)
  return buildCandidates(
    posts,
    new Map([
      ['https://wsss.tistory.com/1603', fixture('article-1603.html')],
      ['https://wsss.tistory.com/1604', fixture('article-1604-multi.html')],
    ]),
  ).items
}

async function signedRequest(
  pathname: string,
  bodyValue: unknown,
  options: { requestId?: string; timestamp?: string; signature?: string } = {},
): Promise<Response> {
  const body = JSON.stringify(bodyValue)
  const timestamp = options.timestamp ?? new Date().toISOString()
  const requestId = options.requestId ?? crypto.randomUUID()
  const calculated = await ingestionSignature('POST', pathname, timestamp, requestId, body, secret)
  return worker.fetch(
    new Request(`https://example.test${pathname}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-Ingestion-Key-Id': 'contract-key',
        'X-Ingestion-Timestamp': timestamp,
        'X-Ingestion-Request-Id': requestId,
        'X-Ingestion-Signature': options.signature ?? calculated.signature,
      },
      body,
    }),
    env(),
    context,
  )
}

beforeEach(() => {
  const migrated = createMigratedDatabase({ includeIngestionSeed: true })
  sqlite = migrated.sqlite
  database = migrated.d1
})
afterEach(() => sqlite.close())

describe('서명된 수집 워크플로 중단 기록', () => {
  const route = '/api/v1/ingestion/workflow-failure'
  const body = {
    sourceKey: 'editorial',
    runId: 12345678901,
    runAttempt: 2,
    trigger: 'schedule',
    startedAt: '2026-01-01T00:00:00Z',
    finishedAt: '2026-01-01T00:03:00Z',
    conclusion: 'failure',
  }
  it('인증, 입력 제한, 실행별 중복 방지, 기존 성공 체크포인트 보존', async () => {
    expect((await signedRequest(route, body, { signature: 'invalid' })).status).toBe(401)
    for (const patch of [
      { sourceKey: 'other' },
      { runId: -1 },
      { runAttempt: 0 },
      { trigger: 'push' },
      { conclusion: 'success' },
      { startedAt: 'bad' },
      { log: 'forbidden' },
      { startedAt: '2026-01-01T00:05:00Z' },
    ]) {
      expect((await signedRequest(route, { ...body, ...patch })).status).toBe(400)
    }
    for (let i = 0; i < 2; i++) {
      const res = await signedRequest(route, body)
      expect(await res.json()).toMatchObject({ data: { id: 'gha-12345678901-2' } })
    }
    expect((await signedRequest(route, { ...body, sourceKey: 'spark' })).status).toBe(409)
    sqlite.exec(`INSERT INTO ingestion_runs(id,discovery_source_id,status,trigger,started_at,checkpoint_after)
      VALUES('success-prev','discovery-editorial','success','schedule','2025-12-01T00:00:00Z','{"category":"Editorial/cssirl","cursor":4}')`)
    expect(
      (await signedRequest(route, { ...body, runAttempt: 3, conclusion: 'cancelled' })).status,
    ).toBe(200)
    expect(
      sqlite
        .prepare(
          "SELECT failure_code,status,checkpoint_after FROM ingestion_runs WHERE id LIKE 'gha-%' ORDER BY id",
        )
        .all(),
    ).toEqual([
      { failure_code: 'WORKFLOW_FAILED', status: 'failed', checkpoint_after: null },
      { failure_code: 'WORKFLOW_CANCELLED', status: 'failed', checkpoint_after: null },
    ])
    const cp = await signedRequest('/api/v1/ingestion/checkpoint', {
      sourceKey: 'editorial',
      category: 'Editorial/cssirl',
    })
    expect(await cp.json()).toMatchObject({ data: { checkpoint: { cursor: 4 } } })
  })
})

describe('P1-CONTENT WSSS signed batch API', () => {
  it('자체 변환의 모든 라우트는 HMAC가 필요하고 확보·ready 조회가 공개를 대신하지 않는다', async () => {
    for (const action of ['claim', 'report', 'bootstrap', 'ready', 'publish']) {
      const r = await worker.fetch(
        new Request('https://example.test/api/v1/ingestion/self-hosting/' + action, {
          method: 'POST',
          body: '{}',
        }),
        env(),
        context,
      )
      expect(r.status).toBe(401)
    }
    expect(
      await (
        await signedRequest('/api/v1/ingestion/batches', {
          runId: 'self-hosting-router',
          trigger: 'manual',
          checkpointBefore: null,
          items: fixtureItems().slice(1, 2),
        })
      ).json(),
    ).toMatchObject({ data: { accepted: 1, failed: 0 } })
    const r = await signedRequest('/api/v1/ingestion/self-hosting/claim', {
      runId: 'claim-router',
      limit: 1,
    })
    expect(r.status).toBe(200)
    const claim = (
      (await r.json()) as {
        data: {
          targets: Array<{ candidateId: string; candidateVersion: number; leaseToken: string }>
        }
      }
    ).data.targets[0]!
    expect(claim.leaseToken).toBeTruthy()
    const held = await signedRequest('/api/v1/ingestion/self-hosting/report', {
      ...claim,
      state: 'blocked',
      failureCode: 'PUBLIC_RAW_ACCESS_REQUIRED',
      failureDetail: 'safe reason',
    })
    expect(held.status).toBe(200)
    const ready = await signedRequest('/api/v1/ingestion/self-hosting/ready', {})
    expect(((await ready.json()) as { data: { items: unknown[] } }).data.items).toEqual([])
    expect(
      sqlite
        .prepare('SELECT status FROM animation_entries WHERE candidate_id=?')
        .get(claim.candidateId)?.status,
    ).toBe('draft')
    expect(
      (
        await signedRequest('/api/v1/ingestion/self-hosting/publish', {
          candidateIds: [claim.candidateId],
        })
      ).status,
    ).toBe(409)
  })
  it('예약 실행 checkpoint를 카테고리별로 이어받고 서명 없는 조회를 거부한다', async () => {
    const pathname = '/api/v1/ingestion/checkpoint'
    const category = 'Animation/GSAP'
    const checkpoint = {
      category,
      page: 1,
      lastPostId: '1603',
      processedExternalIds: ['wsss:1603:0'],
      completedPostIds: ['1603'],
    }
    const unsigned = await worker.fetch(
      new Request(`https://example.test${pathname}`, {
        method: 'POST',
        body: JSON.stringify({ category }),
      }),
      env(),
      context,
    )
    expect(unsigned.status).toBe(401)
    expect((await signedRequest(pathname, { category })).status).toBe(200)

    const batch = await signedRequest('/api/v1/ingestion/batches', {
      runId: 'scheduled-checkpoint-run',
      trigger: 'schedule',
      checkpointBefore: null,
      items: fixtureItems().slice(0, 1),
    })
    expect(batch.status).toBe(200)
    expect(
      (
        await signedRequest('/api/v1/ingestion/runs/scheduled-checkpoint-run/complete', {
          checkpointAfter: checkpoint,
        })
      ).status,
    ).toBe(200)
    expect(
      sqlite
        .prepare("SELECT trigger FROM ingestion_runs WHERE id = 'scheduled-checkpoint-run'")
        .get(),
    ).toEqual({ trigger: 'schedule' })
    expect((await (await signedRequest(pathname, { category })).json()) as object).toMatchObject({
      data: { checkpoint },
    })
    expect(
      (await (await signedRequest(pathname, { category: 'Parallax/Scroll' })).json()) as object,
    ).toMatchObject({ data: { checkpoint: null } })
    expect((await signedRequest(pathname, { category: '../../other' })).status).toBe(400)
  })

  it('새 Pen이 없어도 예약 실행과 완료 게시물 checkpoint를 기록한다', async () => {
    const batch = await signedRequest('/api/v1/ingestion/batches', {
      runId: 'no-new-pen-run',
      trigger: 'schedule',
      checkpointBefore: null,
      items: [],
    })
    expect(batch.status).toBe(200)
    expect((await batch.json()) as object).toMatchObject({
      data: { accepted: 0, duplicates: 0, failed: 0, items: [] },
    })
    const checkpoint = {
      category: 'Animation/GSAP',
      page: 1,
      lastPostId: '1603',
      processedExternalIds: ['wsss:1603:0'],
      completedPostIds: ['1603'],
    }
    expect(
      (
        await signedRequest('/api/v1/ingestion/runs/no-new-pen-run/complete', {
          checkpointAfter: checkpoint,
        })
      ).status,
    ).toBe(200)
    expect(
      sqlite
        .prepare("SELECT status, discovered_count FROM ingestion_runs WHERE id = 'no-new-pen-run'")
        .get(),
    ).toEqual({ status: 'success', discovered_count: 0 })
    expect(
      (await (
        await signedRequest('/api/v1/ingestion/checkpoint', { category: checkpoint.category })
      ).json()) as object,
    ).toMatchObject({ data: { checkpoint } })
  })

  it('Cloudflare 사용량 snapshot을 날짜별 절대값으로 저장하고 관리자에게 표시한다', async () => {
    const date = new Date().toISOString().slice(0, 10)
    const first = await signedRequest('/api/v1/ingestion/usage', {
      date,
      workerRequests: 70_000,
      d1RowsRead: 3_500_000,
      d1RowsWritten: 70_000,
    })
    expect(first.status).toBe(200)
    expect(((await first.json()) as { data: { level: string } }).data.level).toBe('warning')

    const updated = await signedRequest('/api/v1/ingestion/usage', {
      date,
      workerRequests: 90_000,
      d1RowsRead: 4_500_000,
      d1RowsWritten: 90_000,
    })
    expect(updated.status).toBe(200)
    expect(((await updated.json()) as { data: { level: string } }).data.level).toBe('paused')
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM daily_metrics WHERE metric_date = ? AND dimension_key = 'cloudflare'",
        )
        .get(date),
    ).toEqual({ count: 3 })

    const admin = await worker.fetch(
      new Request('http://localhost/api/v1/admin/operations', {
        headers: { 'X-Local-Access-Email': 'owner@local.test' },
      }),
      env(),
      context,
    )
    expect(((await admin.json()) as { data: { usage: { level: string } } }).data.usage.level).toBe(
      'paused',
    )
  })

  it('잘못된 사용량 snapshot을 저장하지 않는다', async () => {
    const response = await signedRequest('/api/v1/ingestion/usage', {
      date: 'not-a-date',
      workerRequests: -1,
      d1RowsRead: 0,
      d1RowsWritten: 0,
    })
    expect(response.status).toBe(400)
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      'INVALID_USAGE_SNAPSHOT',
    )
  })

  it('무료 한도 90%에서 새 수집 batch를 중지한다', async () => {
    const date = new Date().toISOString().slice(0, 10)
    sqlite
      .prepare(
        `INSERT INTO daily_metrics (metric_date, metric_key, dimension_key, count)
         VALUES (?, 'worker_requests', 'cloudflare', 90000)`,
      )
      .run(date)
    const response = await signedRequest('/api/v1/ingestion/batches', {
      runId: 'paused-limit-run',
      trigger: 'schedule',
      checkpointBefore: null,
      items: fixtureItems().slice(0, 1),
    })
    expect(response.status).toBe(429)
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      'INGESTION_PAUSED_LIMIT',
    )
    expect(sqlite.prepare('SELECT COUNT(*) AS count FROM ingestion_runs').get()).toEqual({
      count: 0,
    })
  })

  it('무료 한도 70%에서는 경고를 표시하고 수집을 계속한다', async () => {
    const date = new Date().toISOString().slice(0, 10)
    sqlite
      .prepare(
        `INSERT INTO daily_metrics (metric_date, metric_key, dimension_key, count)
         VALUES (?, 'd1_rows_written', 'cloudflare', 70000)`,
      )
      .run(date)
    const response = await signedRequest('/api/v1/ingestion/batches', {
      runId: 'warning-limit-run',
      trigger: 'manual',
      checkpointBefore: null,
      items: fixtureItems().slice(0, 1),
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('x-ingestion-usage-level')).toBe('warning')
  })

  it('한 번만 초안을 만들고 검증 전에는 비공개이며 재수집이 공개 중지를 되돌리지 않는다', async () => {
    const items = fixtureItems()
    const results = []
    for (let run = 1; run <= 3; run += 1) {
      const response = await signedRequest('/api/v1/ingestion/batches', {
        runId: `run-${run}`,
        trigger: 'manual',
        checkpointBefore: null,
        items,
      })
      expect(response.status).toBe(200)
      results.push((await response.json()) as { data: { accepted: number; duplicates: number } })
    }
    expect(results.map((result) => [result.data.accepted, result.data.duplicates])).toEqual([
      [3, 0],
      [0, 3],
      [0, 3],
    ])
    const entries = sqlite
      .prepare(
        `SELECT e.slug FROM animation_entries e JOIN candidates c ON c.id=e.candidate_id
         JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.active=1
         WHERE c.source_category='Animation/GSAP' AND c.status='analyzing'
           AND e.status='draft' AND e.runtime_verified=0`,
      )
      .all() as Array<{ slug: string }>
    expect(entries).toHaveLength(3)
    const sampleSlug = entries[0]!.slug
    const detail = () =>
      worker.fetch(
        new Request(`https://example.test/api/v1/examples/${sampleSlug}`),
        env(),
        context,
      )
    const preview = await detail()
    expect(preview.status).toBe(404)
    const pending = sqlite
      .prepare(
        "SELECT metadata_json FROM candidates WHERE source_category='Animation/GSAP' LIMIT 1",
      )
      .get() as { metadata_json: string }
    expect(JSON.parse(pending.metadata_json)).toMatchObject({
      selfHosting: { required: true, state: 'queued' },
    })
    sqlite
      .prepare("UPDATE animation_entries SET status='unpublished', published_at=NULL WHERE slug=?")
      .run(sampleSlug)
    const rerun = await signedRequest('/api/v1/ingestion/batches', {
      runId: 'run-after-unpublish',
      trigger: 'manual',
      checkpointBefore: null,
      items,
    })
    expect(await rerun.json()).toMatchObject({ data: { accepted: 0, duplicates: 3, failed: 0 } })
    expect((await detail()).status).toBe(410)
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM candidates WHERE source_category = 'Animation/GSAP'",
        )
        .get(),
    ).toEqual({ count: 3 })
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM source_discoveries WHERE discovery_source_id = 'discovery-wsss'",
        )
        .get(),
    ).toEqual({ count: 3 })
    const saved = sqlite
      .prepare("SELECT metadata_json FROM candidates WHERE source_category = 'Animation/GSAP'")
      .all() as Array<{ metadata_json: string }>
    expect(saved).toHaveLength(3)
    for (const row of saved) {
      const metadata = JSON.parse(row.metadata_json) as Record<string, string>
      expect(metadata.publicTitle).toBeTruthy()
      expect(metadata.summary).toBeTruthy()
      expect(metadata.slug).toMatch(/^pen-/)
    }
  })

  it('Spark 2.0 Pen을 출처별로 저장하고 재실행에서는 중복으로 처리한다', async () => {
    const issues = parseSparkFeed(readFileSync(path.resolve('fixtures/spark/feed.xml'), 'utf8'))
    const items = buildSparkCandidates(issues).items
    const submit = async (runId: string) =>
      signedRequest('/api/v1/ingestion/batches', {
        runId,
        sourceKey: 'spark',
        trigger: 'manual',
        checkpointBefore: null,
        items,
      })
    const first = await submit('spark-fixture-1')
    expect(first.status).toBe(200)
    expect((await first.json()) as { data: { accepted: number; failed: number } }).toMatchObject({
      data: { accepted: 4, failed: 0 },
    })
    const second = await submit('spark-fixture-2')
    expect((await second.json()) as { data: { duplicates: number } }).toMatchObject({
      data: { duplicates: 4 },
    })
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM source_discoveries WHERE discovery_source_id = 'discovery-spark'",
        )
        .get(),
    ).toEqual({ count: 4 })
    const candidate = sqlite
      .prepare(
        "SELECT metadata_json FROM candidates WHERE source_category = 'CodePen/Spark' LIMIT 1",
      )
      .get() as { metadata_json: string }
    expect(JSON.parse(candidate.metadata_json)).toMatchObject({
      slug: expect.stringMatching(/^pen-/),
    })
    const checkpoint = {
      category: 'CodePen/Spark',
      completedIssueIds: ['532'],
      processedExternalIds: items.map((item) => item.externalId),
      lastIssueId: '532',
    }
    expect(
      (
        await signedRequest('/api/v1/ingestion/runs/spark-fixture-1/complete', {
          checkpointAfter: checkpoint,
        })
      ).status,
    ).toBe(200)
    const saved = await signedRequest('/api/v1/ingestion/checkpoint', {
      sourceKey: 'spark',
      category: 'CodePen/Spark',
    })
    expect((await saved.json()) as { data: { checkpoint: unknown } }).toMatchObject({
      data: { checkpoint },
    })
  })

  it('FreeFrontend Pen을 출처와 함께 저장하고 잘못된 발견 URL은 거절한다', async () => {
    const page = FREEFRONTEND_PAGES.find((item) => item.slug === 'css-hero-sections')!
    const items = parseFreeFrontendPage(
      readFileSync(path.resolve('fixtures/freefrontend-hero.html'), 'utf8'),
      page,
    )
    const request = (runId: string, candidates: typeof items) =>
      signedRequest('/api/v1/ingestion/batches', {
        runId,
        sourceKey: 'freefrontend',
        trigger: 'manual',
        checkpointBefore: null,
        items: candidates,
      })
    const first = await request('freefrontend-fixture-1', items)
    expect((await first.json()) as object).toMatchObject({
      data: { accepted: 2, duplicates: 0, failed: 0 },
    })
    const second = await request('freefrontend-fixture-2', items)
    expect((await second.json()) as object).toMatchObject({
      data: { accepted: 0, duplicates: 2, failed: 0 },
    })
    const invalid = await request('freefrontend-fixture-3', [
      {
        ...items[0]!,
        discoveredVia: { ...items[0]!.discoveredVia, url: 'https://example.com/code/other/' },
      },
    ])
    expect((await invalid.json()) as object).toMatchObject({
      data: { accepted: 0, failed: 1 },
    })
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM source_discoveries WHERE discovery_source_id = 'discovery-freefrontend'",
        )
        .get(),
    ).toEqual({ count: 2 })
  })

  it('The Animated Web Pen을 출처별로 저장하고 재실행은 중복으로 처리한다', async () => {
    const items = parseAnimatedWebPage(
      readFileSync(path.resolve('fixtures/animatedweb.html'), 'utf8'),
    )
    const request = (runId: string, candidates: typeof items) =>
      signedRequest('/api/v1/ingestion/batches', {
        runId,
        sourceKey: 'animatedweb',
        trigger: 'manual',
        checkpointBefore: null,
        items: candidates,
      })
    const first = await request('animatedweb-fixture-1', items)
    expect((await first.json()) as object).toMatchObject({
      data: { accepted: 2, duplicates: 0, failed: 0 },
    })
    const second = await request('animatedweb-fixture-2', items)
    expect((await second.json()) as object).toMatchObject({
      data: { accepted: 0, duplicates: 2, failed: 0 },
    })
    const invalid = await request('animatedweb-fixture-3', [
      {
        ...items[0]!,
        discoveredVia: {
          ...items[0]!.discoveredVia,
          url: 'https://example.com/inspiration/other/',
        },
      },
    ])
    expect((await invalid.json()) as object).toMatchObject({ data: { accepted: 0, failed: 1 } })
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM source_discoveries WHERE discovery_source_id = 'discovery-animatedweb'",
        )
        .get(),
    ).toEqual({ count: 2 })
  })

  it('CodeMyUI Pen을 출처별로 저장하고 잘못된 발견 URL은 거절한다', async () => {
    const posts = JSON.parse(readFileSync(path.resolve('fixtures/codemyui.json'), 'utf8'))
    const items = parseCodeMyUiPosts(posts).items
    const request = (runId: string, candidates: typeof items) =>
      signedRequest('/api/v1/ingestion/batches', {
        runId,
        sourceKey: 'codemyui',
        trigger: 'manual',
        checkpointBefore: null,
        items: candidates,
      })
    const first = await request('codemyui-fixture-1', items)
    expect((await first.json()) as object).toMatchObject({
      data: { accepted: 2, duplicates: 0, failed: 0 },
    })
    // A candidate saved before direct publication can still receive suggestions.
    sqlite
      .prepare("UPDATE candidates SET status='review' WHERE source_title='Animated Button'")
      .run()
    const second = await request('codemyui-fixture-2', [
      {
        ...items[0]!,
        tags: [
          ...items[0]!.tags,
          {
            axis: 'section',
            key: 'gallery',
            source: 'inferred',
            confidence: 0.85,
            confirmed: false,
          },
        ],
      },
      items[1]!,
    ])
    expect((await second.json()) as object).toMatchObject({
      data: { accepted: 0, duplicates: 2, failed: 0 },
    })
    expect(
      sqlite
        .prepare(
          `SELECT ct.confirmed FROM candidate_tags ct JOIN tags t ON t.id=ct.tag_id
           JOIN candidates c ON c.id=ct.candidate_id
           WHERE c.source_title='Animated Button' AND t.axis='section' AND t.key='gallery'`,
        )
        .get(),
    ).toEqual({ confirmed: 0 })
    const caseVariant = await request('codemyui-fixture-case', [
      {
        ...items[0]!,
        externalId: 'codemyui:101:Alice:AbC123',
        source: {
          ...items[0]!.source,
          url: 'https://codepen.io/Alice/pen/AbC123',
          canonicalUrl: 'https://codepen.io/Alice/pen/AbC123',
          creatorSlug: 'Alice',
        },
      },
    ])
    expect((await caseVariant.json()) as object).toMatchObject({
      data: { accepted: 0, duplicates: 1, failed: 0 },
    })
    const invalid = await request('codemyui-fixture-3', [
      {
        ...items[0]!,
        discoveredVia: { ...items[0]!.discoveredVia, url: 'https://example.com/other/' },
      },
    ])
    expect((await invalid.json()) as object).toMatchObject({ data: { accepted: 0, failed: 1 } })
    const complete = await signedRequest('/api/v1/ingestion/runs/codemyui-fixture-1/complete', {
      checkpointAfter: {
        category: 'CodeMyUI/All',
        processedExternalIds: items.map((item) => item.externalId),
      },
      sourceInvalidPostIds: [999],
    })
    expect(complete.status).toBe(200)
    expect(
      sqlite
        .prepare(
          "SELECT status, discovered_count, accepted_count, failed_count, failure_code, failure_detail FROM ingestion_runs WHERE id='codemyui-fixture-1'",
        )
        .get(),
    ).toEqual({
      status: 'partial',
      discovered_count: 3,
      accepted_count: 2,
      failed_count: 1,
      failure_code: 'SOURCE_ITEM_PARSE_FAILED',
      failure_detail: 'CodeMyUI post IDs: 999',
    })
    const saved = await signedRequest('/api/v1/ingestion/checkpoint', {
      sourceKey: 'codemyui',
      category: 'CodeMyUI/All',
    })
    expect((await saved.json()) as object).toMatchObject({
      data: { checkpoint: { knownInvalidPostIds: [999] } },
    })
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM source_discoveries WHERE discovery_source_id = 'discovery-codemyui'",
        )
        .get(),
    ).toEqual({ count: 2 })
  })

  it('팀 계정 CodePen Pen도 후보로 저장한다', async () => {
    const item = fixtureItems()[0]!
    const response = await signedRequest('/api/v1/ingestion/batches', {
      runId: 'team-pen-run',
      trigger: 'manual',
      checkpointBefore: null,
      items: [
        {
          ...item,
          externalId: 'wsss:1052:0',
          discoveredVia: {
            key: 'wsss',
            url: 'https://wsss.tistory.com/1052',
            category: 'Parallax/Scroll',
          },
          source: {
            ...item.source,
            url: 'https://codepen.io/team/keyframers/pen/ZMRMEw',
            canonicalUrl: 'https://codepen.io/team/keyframers/pen/ZMRMEw',
            creatorSlug: 'team/keyframers',
          },
        },
      ],
    })
    expect(response.status).toBe(200)
    expect((await response.json()) as { data: { accepted: number; failed: number } }).toMatchObject(
      { data: { accepted: 1, failed: 0 } },
    )
  })

  it('정상 HMAC만 받고 만료 timestamp와 request ID 재사용을 거절한다', async () => {
    const body = {
      runId: 'auth-run',
      trigger: 'manual',
      checkpointBefore: null,
      items: fixtureItems().slice(0, 1),
    }
    expect(
      (await signedRequest('/api/v1/ingestion/batches', body, { signature: '0'.repeat(64) }))
        .status,
    ).toBe(401)
    expect(
      (
        await signedRequest('/api/v1/ingestion/batches', body, {
          timestamp: '2020-01-01T00:00:00.000Z',
        })
      ).status,
    ).toBe(401)
    const requestId = 'replay-request'
    expect((await signedRequest('/api/v1/ingestion/batches', body, { requestId })).status).toBe(200)
    const replay = await signedRequest('/api/v1/ingestion/batches', body, { requestId })
    expect(replay.status).toBe(409)
    expect(((await replay.json()) as { error: { code: string } }).error.code).toBe(
      'INGESTION_REPLAYED',
    )
  })

  it('완료 요청이 checkpoint와 실행 집계를 저장한다', async () => {
    const items = fixtureItems().slice(0, 1)
    await signedRequest('/api/v1/ingestion/batches', {
      runId: 'complete-run',
      trigger: 'manual',
      checkpointBefore: null,
      items,
    })
    const complete = await signedRequest('/api/v1/ingestion/runs/complete-run/complete', {
      checkpointAfter: { page: 1, lastPostId: '1603' },
    })
    expect(complete.status).toBe(200)
    expect(
      sqlite
        .prepare(
          "SELECT status, accepted_count, checkpoint_after FROM ingestion_runs WHERE id = 'complete-run'",
        )
        .get(),
    ).toEqual({
      status: 'success',
      accepted_count: 1,
      checkpoint_after: '{"page":1,"lastPostId":"1603"}',
    })
    const adminResponse = await worker.fetch(
      new Request('http://localhost/api/v1/admin/ingestion-runs', {
        headers: { 'X-Local-Access-Email': 'owner@local.test' },
      }),
      env(),
      context,
    )
    const adminBody = (await adminResponse.json()) as {
      data: { items: Array<{ id: string; acceptedCount: number }> }
    }
    expect(adminBody.data.items).toContainEqual(
      expect.objectContaining({ id: 'complete-run', acceptedCount: 1 }),
    )
  })
  it('항목 일부가 실패하면 성공 후보를 유지하고 run을 partial로 완료한다', async () => {
    const items: unknown[] = [fixtureItems()[0]!, { externalId: 'wsss:999:0' }]
    const batch = await signedRequest('/api/v1/ingestion/batches', {
      runId: 'partial-run',
      trigger: 'manual',
      checkpointBefore: null,
      items,
    })
    const batchBody = (await batch.json()) as { data: { accepted: number; failed: number } }
    expect(batchBody.data).toMatchObject({ accepted: 1, failed: 1 })

    await signedRequest('/api/v1/ingestion/runs/partial-run/complete', {
      checkpointAfter: { page: 1, lastPostId: '1603' },
    })
    expect(
      sqlite
        .prepare(
          "SELECT status, accepted_count, failed_count FROM ingestion_runs WHERE id = 'partial-run'",
        )
        .get(),
    ).toEqual({ status: 'partial', accepted_count: 1, failed_count: 1 })
  })
})

function editorialFixture() {
  const canonical = 'https://codepen.io/editor/rssdemo/pen/01a20b14-49eb-7bdb-bc82-1d54deef4d4b'
  return {
    externalId:
      'editorial:codepenblog:0123456789abcdef:editor~rssdemo:01a20b14-49eb-7bdb-bc82-1d54deef4d4b',
    discoveredVia: {
      key: 'editorial',
      url: 'https://blog.codepen.io/2026/12/09/orbit-demo/',
      category: 'Editorial/codepenblog',
    },
    source: {
      type: 'codepen',
      url: canonical,
      canonicalUrl: canonical,
      creatorSlug: 'editor/rssdemo',
      creatorName: 'rssdemo',
      title: 'Orbit demo',
    },
    suggestedTitleKo: 'Orbit demo',
    tags: [],
  }
}

describe('Editorial RSS 서명 수집 계약', () => {
  it.each([
    ['devto', 'https://dev.to/alice/css-orbit'],
    ['cssirl', 'https://css-irl.info/gallery/'],
    ['bramus', 'https://www.bram.us/2026/12/20/orbit/'],
    ['smashing', 'https://smashingmagazine.com/2026/12/orbit/'],
  ] as const)('%s 발견은 독립 출처의 미검증 초안으로만 저장한다', async (id, url) => {
    const item = editorialFixture()
    item.externalId = item.externalId.replace('codepenblog', id)
    item.discoveredVia.url = url
    item.discoveredVia.category = 'Editorial/' + id
    const response = await signedRequest('/api/v1/ingestion/batches', {
      runId: 'editorial-' + id + '-test',
      sourceKey: 'editorial',
      trigger: 'manual',
      checkpointBefore: null,
      items: [item],
    })
    expect(await response.json()).toMatchObject({ data: { accepted: 1, failed: 0 } })
    expect(
      sqlite
        .prepare(
          'SELECT e.status,e.runtime_verified,c.status AS candidate FROM animation_entries e JOIN candidates c ON e.candidate_id=c.id WHERE c.source_category=?',
        )
        .get(item.discoveredVia.category),
    ).toMatchObject({ status: 'draft', runtime_verified: 0, candidate: 'analyzing' })
  })
  it('출처별 발견을 보존하고 중복이나 공개 중지 상태를 다시 공개하지 않는다', async () => {
    const item = editorialFixture()
    const submit = (runId: string, items: unknown[]) =>
      signedRequest('/api/v1/ingestion/batches', {
        runId,
        sourceKey: 'editorial',
        trigger: 'manual',
        checkpointBefore: null,
        items,
      })
    expect(await (await submit('editorial-first', [item])).json()).toMatchObject({
      data: { accepted: 1, duplicates: 0, failed: 0 },
    })
    sqlite
      .prepare(
        "UPDATE animation_entries SET status='unpublished',published_at=NULL WHERE candidate_id IN (SELECT id FROM candidates WHERE source_category='Editorial/codepenblog')",
      )
      .run()
    const other = {
      ...item,
      externalId: item.externalId.replace(
        'codepenblog:0123456789abcdef',
        'csstricks:fedcba9876543210',
      ),
      discoveredVia: {
        key: 'editorial',
        url: 'https://css-tricks.com/orbit-demo/',
        category: 'Editorial/csstricks',
      },
    }
    expect(await (await submit('editorial-again', [other])).json()).toMatchObject({
      data: { accepted: 0, duplicates: 1, failed: 0 },
    })
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM source_discoveries WHERE discovery_source_id='discovery-editorial'",
        )
        .get(),
    ).toEqual({ count: 2 })
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM animation_entries WHERE status='published' AND candidate_id IN(SELECT id FROM candidates WHERE source_category LIKE 'Editorial/%')",
        )
        .get(),
    ).toEqual({ count: 0 })
  })

  it('임의 host·관리자 경로·출처 category·외부 ID 위조를 거부한다', async () => {
    const item = editorialFixture()
    const items = [
      { ...item, discoveredVia: { ...item.discoveredVia, url: 'https://evil.test/article/' } },
      {
        ...item,
        discoveredVia: { ...item.discoveredVia, url: 'https://blog.codepen.io/wp-admin/' },
      },
      { ...item, discoveredVia: { ...item.discoveredVia, category: 'Editorial/csstricks' } },
      { ...item, externalId: item.externalId.replace('editor~rssdemo', 'editor~other') },
    ]
    const distinct = items.map((item, index) => ({
      ...item,
      externalId: item.externalId.replace('0123456789abcdef', String(index).padStart(16, '0')),
    }))
    const response = await signedRequest('/api/v1/ingestion/batches', {
      runId: 'editorial-invalid',
      sourceKey: 'editorial',
      trigger: 'manual',
      checkpointBefore: null,
      items: distinct,
    })
    expect(await response.json()).toMatchObject({ data: { accepted: 0, duplicates: 0, failed: 4 } })
  })

  it('일부 기사 실패를 partial과 실패 URL로 남기고 출처별 checkpoint를 이어받는다', async () => {
    const item = editorialFixture(),
      runId = 'editorial-partial'
    await signedRequest('/api/v1/ingestion/batches', {
      runId,
      sourceKey: 'editorial',
      trigger: 'manual',
      checkpointBefore: null,
      items: [item],
    })
    const checkpoint = {
      category: 'Editorial/codepenblog',
      processedExternalIds: [item.externalId],
      failedArticles: [
        { url: 'https://blog.codepen.io/2026/12/09/missing-demo/', code: 'SOURCE_UNAVAILABLE' },
      ],
    }
    const response = await signedRequest('/api/v1/ingestion/runs/' + runId + '/complete', {
      checkpointAfter: checkpoint,
      sourceFailures: checkpoint.failedArticles,
    })
    expect(response.status).toBe(200)
    expect(
      sqlite
        .prepare(
          'SELECT status,accepted_count,failed_count,failure_code FROM ingestion_runs WHERE id=?',
        )
        .get(runId),
    ).toEqual({
      status: 'partial',
      accepted_count: 1,
      failed_count: 1,
      failure_code: 'SOURCE_ARTICLE_FAILED',
    })
    expect(
      await (
        await signedRequest('/api/v1/ingestion/checkpoint', {
          sourceKey: 'editorial',
          category: 'Editorial/codepenblog',
        })
      ).json(),
    ).toMatchObject({ data: { checkpoint } })
    expect(
      await (
        await signedRequest('/api/v1/ingestion/checkpoint', {
          sourceKey: 'editorial',
          category: 'Editorial/csstricks',
        })
      ).json(),
    ).toMatchObject({ data: { checkpoint: null } })
    const invalid = await signedRequest('/api/v1/ingestion/runs/' + runId + '/complete', {
      checkpointAfter: checkpoint,
      sourceFailures: [{ url: 'https://example.com/private', code: 'SOURCE_UNAVAILABLE' }],
    })
    expect(invalid.status).toBe(400)
  })
})

describe('Editorial RSS 빈 실행', () => {
  it('새 Pen이 없는 정상 실행도 source별 checkpoint와 0건 사유를 보존한다', async () => {
    const runId = 'editorial-empty'
    const batch = await signedRequest('/api/v1/ingestion/batches', {
      runId,
      sourceKey: 'editorial',
      trigger: 'schedule',
      checkpointBefore: null,
      items: [],
    })
    expect(await batch.json()).toMatchObject({ data: { accepted: 0, duplicates: 0, failed: 0 } })
    const checkpoint = {
      category: 'Editorial/csstricks',
      sourceId: 'csstricks',
      processedExternalIds: [],
      articleStates: [],
      cursor: 0,
      zeroReason: 'NO_DUE_ARTICLES',
      metrics: { articlesSeen: 0, discoveredPens: 0, alreadyProcessedPens: 0, pendingPens: 0 },
    }
    const complete = await signedRequest('/api/v1/ingestion/runs/' + runId + '/complete', {
      checkpointAfter: checkpoint,
      sourceFailures: [],
    })
    expect(complete.status).toBe(200)
    expect(
      sqlite
        .prepare('SELECT status,accepted_count,failed_count FROM ingestion_runs WHERE id=?')
        .get(runId),
    ).toEqual({ status: 'success', accepted_count: 0, failed_count: 0 })
    expect(
      await (
        await signedRequest('/api/v1/ingestion/checkpoint', {
          sourceKey: 'editorial',
          category: 'Editorial/csstricks',
        })
      ).json(),
    ).toMatchObject({ data: { checkpoint } })
  })
})
