// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DatabaseSync } from 'node:sqlite'
import worker from '../../server/index'
import { createAdminSessionToken } from '../../server/auth'
import { createMigratedDatabase } from './database'

let sqlite: DatabaseSync
let database: D1Database
const context = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext
const ownerId = '12345678'
const sessionSecret = 'admin-session-contract-secret-at-least-32-bytes'
const env = () => ({
  DB: database,
  ADMIN_GITHUB_USER_ID: ownerId,
  ADMIN_SESSION_SECRET: sessionSecret,
  LOCAL_ADMIN_SIMULATION: 'false',
})

async function request(
  path: string,
  init: RequestInit = {},
  githubUserId = ownerId,
): Promise<Response> {
  const headers = new Headers(init.headers)
  if (githubUserId) {
    headers.set(
      'Cookie',
      `kwak_admin_session=${await createAdminSessionToken(
        githubUserId,
        sessionSecret,
        'https://example.test',
      )}`,
    )
  }
  if (init.method && init.method !== 'GET') {
    headers.set('Origin', 'https://example.test')
    headers.set('content-type', 'application/json')
  }
  return worker.fetch(
    new Request(`https://example.test${path}`, { ...init, headers }),
    env(),
    context,
  )
}

beforeEach(() => {
  const migrated = createMigratedDatabase({ includeAdminSeed: true })
  sqlite = migrated.sqlite
  database = migrated.d1
})
afterEach(() => {
  vi.restoreAllMocks()
  sqlite.close()
})

describe('P1-ADMIN 관리자 검수 계약', () => {
  it('자체 실행 상태는 소유자만 조회하고 lease·비밀 필드는 노출하지 않는다', async () => {
    sqlite.prepare('UPDATE candidates SET metadata_json=? WHERE id=?').run(
      JSON.stringify({
        selfHosting: {
          required: true,
          state: 'blocked',
          attempts: 1,
          failureCode: 'PUBLIC_RAW_ACCESS_REQUIRED',
          leaseToken: 'private-no-leak',
          secret: 'private-source',
        },
      }),
      'candidate-admin-tutorial',
    )
    expect((await request('/api/v1/admin/self-hosting', {}, '')).status).toBe(401)
    expect((await request('/api/v1/admin/self-hosting', {}, 'other-user')).status).toBe(403)
    const r = await request('/api/v1/admin/self-hosting')
    expect(r.status).toBe(200)
    const text = await r.text()
    expect(text).not.toContain('private-')
    expect(JSON.parse(text).data.counts.blocked).toBe(1)
  })
  it('소유자 편집이 pending 증거를 무효화해도 자체 변환 필수 조건은 유지한다', async () => {
    sqlite.prepare('UPDATE candidates SET metadata_json=? WHERE id=?').run(
      JSON.stringify({
        selfHosting: {
          required: true,
          state: 'ready',
          attempts: 1,
          version: 'a'.repeat(20),
          leaseToken: 'private-no-leak',
          artifactSha256: 'b'.repeat(64),
        },
      }),
      'candidate-admin-tutorial',
    )
    const payload = {
      version: 1,
      sourceTitle: '수정 제목',
      publicTitle: '공개 제목',
      summary: '충분한 요약',
      slug: 'updated-admin-candidate',
      difficulty: 'intermediate',
      featured: false,
      interactionNote: '스크롤',
      creatorName: 'GreenSock',
      licenseCode: 'MIT',
      licenseEvidenceUrl: 'https://codepen.io/GreenSock/pen/LYpgKPe',
      tagIds: ['tag-technology-gsap'],
    }
    const r = await request('/api/v1/admin/candidates/candidate-admin-tutorial', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
    expect(r.status).toBe(200)
    const row = sqlite
      .prepare('SELECT metadata_json FROM candidates WHERE id=?')
      .get('candidate-admin-tutorial')!
    const h = JSON.parse(row.metadata_json as string).selfHosting
    expect(h).toMatchObject({ required: true, state: 'queued', failureCode: 'INPUT_CHANGED' })
    expect(h).not.toHaveProperty('leaseToken')
    expect(h).not.toHaveProperty('version')
    const approve = await request('/api/v1/admin/candidates/candidate-admin-tutorial/approve', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'selfhost-required' },
      body: JSON.stringify({ version: 2 }),
    })
    expect(approve.status).toBe(409)
    expect(await approve.json()).toMatchObject({ error: { code: 'SELF_HOSTING_REQUIRED' } })
  })
  it('인증 없음은 401, 허용되지 않은 GitHub 사용자는 403이다', async () => {
    expect((await request('/api/v1/admin/candidates', {}, '')).status).toBe(401)
    expect((await request('/api/v1/admin/candidates', {}, '99999999')).status).toBe(403)
  })

  it('예약 수집 0건 성공과 실패 코드를 owner 이력에서 구분한다', async () => {
    sqlite.exec(`
      INSERT INTO discovery_sources (id, key, name, base_url, active, config_json)
      VALUES ('discovery-wsss', 'wsss', 'WSSS', 'https://wsss.tistory.com/', 1, '{}');
      INSERT INTO ingestion_runs (
        id, discovery_source_id, status, trigger, discovered_count, accepted_count,
        duplicate_count, failed_count, started_at, finished_at, failure_code
      ) VALUES
        ('run-empty', 'discovery-wsss', 'success', 'schedule', 0, 0, 0, 0,
          '2026-11-03T08:31:00.000Z', '2026-11-03T08:32:00.000Z', NULL),
        ('run-failed', 'discovery-wsss', 'failed', 'manual', 2, 0, 0, 2,
          '2026-11-03T09:00:00.000Z', '2026-11-03T09:01:00.000Z', 'ARTICLE_UNAVAILABLE');
    `)

    expect((await request('/api/v1/admin/ingestion-runs', {}, '')).status).toBe(401)
    const response = await request('/api/v1/admin/ingestion-runs')
    const body = (await response.json()) as {
      data: {
        items: Array<{
          id: string
          sourceName: string
          status: string
          trigger: string
          acceptedCount: number
          failedCount: number
          failureCode: string | null
        }>
      }
    }
    expect(response.status).toBe(200)
    expect(body.data.items[0]).toMatchObject({
      id: 'run-failed',
      sourceName: 'WSSS',
      status: 'failed',
      trigger: 'manual',
      failedCount: 2,
      failureCode: 'ARTICLE_UNAVAILABLE',
    })
    expect(body.data.items[1]).toMatchObject({
      id: 'run-empty',
      sourceName: 'WSSS',
      status: 'success',
      trigger: 'schedule',
      acceptedCount: 0,
      failureCode: null,
    })
    sqlite.exec(`WITH RECURSIVE seq(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM seq WHERE i<51)
      INSERT INTO ingestion_runs (id,discovery_source_id,status,trigger,started_at)
      SELECT 'manual-'||i,'discovery-wsss','success','manual','2026-11-04T10:00:00.000Z' FROM seq`)
    const history = (await (await request('/api/v1/admin/ingestion-runs')).json()) as typeof body
    expect(history.data.items.at(-1)?.id).toBe('run-empty')
  })

  it('P1-ADMIN-01 실제 CodePen 후보와 태그를 반환한다', async () => {
    const response = await request('/api/v1/admin/candidates?status=review&sort=oldest')
    const body = (await response.json()) as { data: { items: Array<{ id: string }> } }
    expect(response.status).toBe(200)
    expect(body.data.items.map((item) => item.id)).toContain('candidate-admin-tutorial')
    const detail = await request('/api/v1/admin/candidates/candidate-admin-tutorial')
    const detailBody = (await detail.json()) as { data: { embedUrl: string; tags: unknown[] } }
    expect(detailBody.data.embedUrl).toContain('codepen.io/GreenSock/embed/LYpgKPe')
    expect(detailBody.data.tags.length).toBeGreaterThan(0)
  })

  it('기존 후보의 비어 있는 공개 문구를 관리자 상세에서 제안한다', async () => {
    sqlite
      .prepare("UPDATE candidates SET metadata_json = '{}' WHERE id = 'candidate-admin-tutorial'")
      .run()
    const response = await request('/api/v1/admin/candidates/candidate-admin-tutorial')
    const body = (await response.json()) as {
      data: { publicTitle: string; summary: string; slug: string }
    }
    expect(response.status).toBe(200)
    expect(body.data.publicTitle).toBeTruthy()
    expect(body.data.summary).toBeTruthy()
    expect(body.data.slug).toMatch(/^pen-greensock-lypgkpe-/)
  })

  it('기존 Canvas 후보에 태그를 제안하고 소유자 확인 후 공개할 수 있다', async () => {
    sqlite
      .prepare("DELETE FROM candidate_tags WHERE candidate_id = 'candidate-admin-tutorial'")
      .run()
    sqlite
      .prepare(
        "UPDATE candidates SET source_category = 'Particles/Canvas', source_title = 'Floating particles' WHERE id = 'candidate-admin-tutorial'",
      )
      .run()
    const detailResponse = await request('/api/v1/admin/candidates/candidate-admin-tutorial')
    const detailBody = (await detailResponse.json()) as {
      data: { tags: Array<{ id: string; key: string; confirmed: boolean }> }
    }
    expect(detailBody.data.tags).toContainEqual(
      expect.objectContaining({ id: 'tag-technology-canvas', key: 'canvas', confirmed: false }),
    )

    const update = await request('/api/v1/admin/candidates/candidate-admin-tutorial', {
      method: 'PATCH',
      body: JSON.stringify({
        version: 1,
        sourceTitle: 'Floating particles',
        publicTitle: 'Floating particles',
        summary: 'Canvas 파티클 움직임을 확인할 수 있는 예제입니다.',
        slug: 'floating-particles-review',
        difficulty: 'intermediate',
        featured: false,
        interactionNote: '',
        creatorName: 'GreenSock',
        licenseCode: 'MIT',
        licenseEvidenceUrl: 'https://codepen.io/GreenSock/pen/LYpgKPe',
        tagIds: ['tag-technology-canvas'],
      }),
    })
    expect(update.status).toBe(200)
    const preview = await request(
      '/api/v1/admin/candidates/candidate-admin-tutorial/preview-checks',
      {
        method: 'POST',
        body: JSON.stringify({
          result: 'pass',
          penKey: 'GreenSock/LYpgKPe',
          viewport: 'desktop',
          failureCodes: [],
        }),
      },
    )
    expect(preview.status).toBe(200)
    const approve = await request('/api/v1/admin/candidates/candidate-admin-tutorial/approve', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'canvas-approval' },
      body: JSON.stringify({ version: 2 }),
    })
    expect(approve.status).toBe(201)
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM entry_tags WHERE animation_entry_id = (SELECT id FROM animation_entries WHERE candidate_id = 'candidate-admin-tutorial') AND tag_id = 'tag-technology-canvas'",
        )
        .get(),
    ).toEqual({ count: 1 })
  })

  it('스크롤 Trigger 태그만 있어도 Preview 확인 후 승인한다', async () => {
    sqlite
      .prepare(
        "DELETE FROM candidate_tags WHERE candidate_id = 'candidate-admin-tutorial' AND tag_id <> 'tag-trigger-scroll'",
      )
      .run()
    const preview = await request(
      '/api/v1/admin/candidates/candidate-admin-tutorial/preview-checks',
      {
        method: 'POST',
        body: JSON.stringify({
          result: 'pass',
          penKey: 'GreenSock/LYpgKPe',
          viewport: 'desktop',
          failureCodes: [],
        }),
      },
    )
    expect(preview.status).toBe(200)
    const approve = await request('/api/v1/admin/candidates/candidate-admin-tutorial/approve', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'scroll-only-approval' },
      body: JSON.stringify({ version: 1 }),
    })
    expect(approve.status).toBe(201)
  })

  it('Heroes라는 단어에서 과거에 잘못 추론한 Hero 태그는 제안하지 않는다', async () => {
    sqlite
      .prepare("DELETE FROM candidate_tags WHERE candidate_id = 'candidate-admin-tutorial'")
      .run()
    sqlite
      .prepare(
        `INSERT INTO candidate_tags (candidate_id, tag_id, source, confidence, confirmed)
         VALUES ('candidate-admin-tutorial', 'tag-section-hero', 'inferred', 0.7, 0)`,
      )
      .run()
    sqlite
      .prepare(
        "UPDATE candidates SET source_title = 'COMICS HEROES IN POLYGONS', source_category = 'Animation/Animation' WHERE id = 'candidate-admin-tutorial'",
      )
      .run()
    const response = await request('/api/v1/admin/candidates/candidate-admin-tutorial')
    const body = (await response.json()) as { data: { tags: Array<{ key: string }> } }
    expect(body.data.tags.some((tag) => tag.key === 'hero')).toBe(false)
  })

  it('사전 분류는 owner 전용이며 전체 검수 대기를 반환한다', async () => {
    expect((await request('/api/v1/admin/candidates/triage', {}, '')).status).toBe(401)
    const response = await request('/api/v1/admin/candidates/triage')
    const body = (await response.json()) as {
      data: { items: Array<{ id: string; bucket: string }>; bucketCounts: Record<string, number> }
    }
    expect(response.status).toBe(200)
    expect(body.data.items.find((item) => item.id === 'candidate-admin-tutorial')?.bucket).toBe(
      'preview-needed',
    )
    expect(body.data.bucketCounts['preview-needed']).toBeGreaterThan(0)
  })

  it('팀 계정 CodePen 후보에도 관리자 Preview URL을 만든다', async () => {
    sqlite
      .prepare(
        `UPDATE sources SET canonical_url = ?
         WHERE id = (SELECT source_id FROM candidates WHERE id = 'candidate-admin-tutorial')`,
      )
      .run('https://codepen.io/team/keyframers/pen/ZMRMEw')
    const response = await request('/api/v1/admin/candidates/candidate-admin-tutorial')
    const body = (await response.json()) as { data: { embedUrl: string; penKey: string } }
    expect(response.status).toBe(200)
    expect(body.data.embedUrl).toContain('codepen.io/team/keyframers/embed/ZMRMEw')
    expect(body.data.penKey).toBe('team/keyframers/ZMRMEw')
  })

  it('P1-ADMIN-05 오래된 version 수정을 409로 거절한다', async () => {
    const payload = {
      version: 1,
      sourceTitle: '수정 제목',
      publicTitle: '공개 제목',
      summary: '충분한 요약',
      slug: 'updated-admin-candidate',
      difficulty: 'intermediate',
      featured: false,
      interactionNote: '스크롤',
      creatorName: 'GreenSock',
      licenseCode: 'MIT',
      licenseEvidenceUrl: 'https://codepen.io/GreenSock/pen/LYpgKPe',
      tagIds: ['tag-technology-gsap'],
    }
    expect(
      (
        await request('/api/v1/admin/candidates/candidate-admin-tutorial', {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      ).status,
    ).toBe(200)
    expect(
      (
        await request('/api/v1/admin/candidates/candidate-admin-tutorial', {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      ).status,
    ).toBe(409)
  })

  it('P1-ADMIN-06 Preview 확인 없이는 승인할 수 없다', async () => {
    const response = await request('/api/v1/admin/candidates/candidate-admin-tutorial/approve', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'without-preview' },
      body: JSON.stringify({ version: 1 }),
    })
    const body = (await response.json()) as { error: { code: string } }
    expect(response.status).toBe(409)
    expect(body.error.code).toBe('PREVIEW_CHECK_REQUIRED')
  })

  it('P1-ADMIN-07 승인 트랜잭션과 멱등성이 Entry 하나를 유지한다', async () => {
    const preview = await request(
      '/api/v1/admin/candidates/candidate-admin-tutorial/preview-checks',
      {
        method: 'POST',
        body: JSON.stringify({
          result: 'pass',
          penKey: 'GreenSock/LYpgKPe',
          viewport: 'desktop',
          failureCodes: [],
        }),
      },
    )
    expect(preview.status).toBe(200)
    const init = {
      method: 'POST',
      headers: { 'Idempotency-Key': 'same-approval-key' },
      body: JSON.stringify({ version: 1 }),
    }
    expect(
      (await request('/api/v1/admin/candidates/candidate-admin-tutorial/approve', init)).status,
    ).toBe(201)
    expect(
      (await request('/api/v1/admin/candidates/candidate-admin-tutorial/approve', init)).status,
    ).toBe(201)
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM animation_entries WHERE candidate_id = 'candidate-admin-tutorial'",
        )
        .get(),
    ).toEqual({ count: 1 })
    expect(
      sqlite.prepare("SELECT status FROM candidates WHERE id = 'candidate-admin-tutorial'").get(),
    ).toEqual({ status: 'approved' })
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM review_decisions WHERE target_id = 'candidate-admin-tutorial' AND decision = 'approve'",
        )
        .get(),
    ).toEqual({ count: 1 })
  })

  it('P1-ADMIN-07 승인 도중 실패하면 앞선 INSERT도 모두 되돌린다', async () => {
    await request('/api/v1/admin/candidates/candidate-admin-tutorial/preview-checks', {
      method: 'POST',
      body: JSON.stringify({
        result: 'pass',
        penKey: 'GreenSock/LYpgKPe',
        viewport: 'desktop',
        failureCodes: [],
      }),
    })
    sqlite.exec(`CREATE TRIGGER reject_test_approval
      BEFORE INSERT ON review_decisions
      WHEN NEW.decision = 'approve'
      BEGIN SELECT RAISE(ABORT, 'forced approval failure'); END`)

    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const response = await request('/api/v1/admin/candidates/candidate-admin-tutorial/approve', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'forced-failure' },
      body: JSON.stringify({ version: 1 }),
    })
    expect(response.status).toBe(500)
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ event: 'request_error' }))
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM animation_entries WHERE candidate_id = 'candidate-admin-tutorial'",
        )
        .get(),
    ).toEqual({ count: 0 })
    expect(
      sqlite.prepare("SELECT status FROM candidates WHERE id = 'candidate-admin-tutorial'").get(),
    ).toEqual({ status: 'review' })
  })
  it('P1-OPS-04 공개 Preview 실패를 관리자에게 표시하고 P1-ADMIN-06 공개를 중지한다', async () => {
    expect((await request('/api/v1/admin/examples', {}, '')).status).toBe(401)
    const beforeBody = (await (await request('/api/v1/admin/examples')).json()) as {
      data: { counts: { total: number; unchecked: number; passed: number; failed: number } }
    }
    const failed = await request('/api/v1/admin/examples/entry-basic-1/preview-checks', {
      method: 'POST',
      body: JSON.stringify({
        result: 'fail',
        viewport: 'desktop',
        failureCodes: ['broken-preview'],
      }),
    })
    expect(failed.status).toBe(200)
    const list = await request('/api/v1/admin/examples')
    const body = (await list.json()) as {
      data: {
        counts: { total: number; unchecked: number; passed: number; failed: number }
        items: Array<{ id: string; previewResult: string; failureCodes: string[] }>
      }
    }
    expect(body.data.counts.total).toBe(beforeBody.data.counts.total)
    expect(body.data.counts.failed).toBe(beforeBody.data.counts.failed + 1)
    expect(body.data.items.find((item) => item.id === 'entry-basic-1')).toMatchObject({
      previewResult: 'fail',
      failureCodes: ['broken-preview'],
    })
    const failedOnly = (await (await request('/api/v1/admin/examples?filter=failed')).json()) as {
      data: { items: Array<{ id: string }> }
    }
    expect(failedOnly.data.items.some((item) => item.id === 'entry-basic-1')).toBe(true)
    const uncheckedOnly = (await (
      await request('/api/v1/admin/examples?filter=unchecked')
    ).json()) as {
      data: { items: Array<{ id: string }> }
    }
    expect(uncheckedOnly.data.items.some((item) => item.id === 'entry-basic-1')).toBe(false)
    expect((await request('/api/v1/admin/examples?filter=unknown')).status).toBe(400)

    const response = await request('/api/v1/admin/examples/entry-basic-1/unpublish', {
      method: 'POST',
      body: JSON.stringify({ reasonCode: 'owner-request', note: '운영 검증을 위한 공개 중지' }),
    })
    expect(response.status).toBe(200)
    const publicResponse = await worker.fetch(
      new Request('https://example.test/api/v1/examples/gsap-basic-tween'),
      env(),
      context,
    )
    expect(publicResponse.status).toBe(410)
    const after = await request('/api/v1/admin/examples')
    const afterBody = (await after.json()) as {
      data: { counts: { total: number; failed: number }; items: Array<{ id: string }> }
    }
    expect(afterBody.data.items.some((item) => item.id === 'entry-basic-1')).toBe(false)
    expect(afterBody.data.counts.total).toBe(beforeBody.data.counts.total - 1)
    expect(afterBody.data.counts.failed).toBe(beforeBody.data.counts.failed)
  })

  it('공개 Hero 태그는 Owner의 실행 확인 후에만 확정하고 제외 결정도 기록한다', async () => {
    const path = '/api/v1/admin/examples/entry-legacy-08/hero-review'
    const exclude = {
      method: 'POST',
      body: JSON.stringify({ decision: 'exclude', note: '부분 효과' }),
    }
    expect((await request(path, exclude, '')).status).toBe(401)
    expect((await request(path, exclude)).status).toBe(200)
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM entry_tags WHERE animation_entry_id='entry-legacy-08' AND tag_id='tag-section-hero'",
        )
        .get(),
    ).toEqual({ count: 0 })
    const confirm = {
      method: 'POST',
      body: JSON.stringify({ decision: 'confirm', note: '실행 화면과 전체 Hero 구성 확인' }),
    }
    const blocked = await request(path, confirm)
    expect(blocked.status).toBe(409)
    const pen = sqlite
      .prepare("SELECT pen_key FROM codepen_refs WHERE animation_entry_id='entry-legacy-08'")
      .get() as { pen_key: string }
    expect(
      (
        await request('/api/v1/admin/examples/entry-legacy-08/preview-checks', {
          method: 'POST',
          body: JSON.stringify({ result: 'pass', viewport: 'desktop', failureCodes: [] }),
        })
      ).status,
    ).toBe(200)
    expect(pen.pen_key).toBeTruthy()
    expect((await request(path, confirm)).status).toBe(200)
    expect(
      sqlite
        .prepare(
          "SELECT source, confirmed FROM entry_tags WHERE animation_entry_id='entry-legacy-08' AND tag_id='tag-section-hero'",
        )
        .get(),
    ).toEqual({ source: 'admin', confirmed: 1 })
    expect(
      sqlite
        .prepare(
          "SELECT COUNT(*) AS count FROM review_decisions WHERE target_id='entry-legacy-08' AND reason_code IN ('hero-confirmed', 'hero-excluded')",
        )
        .get(),
    ).toEqual({ count: 2 })
  })
})
