// @vitest-environment node
import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { createMigratedDatabase } from './database'
import { readSelfHostingSummary } from '../../server/selfHostingStatus'
import { readFileSync } from 'node:fs'
import rebuilds from '../../server/rebuiltPreviewCatalog.json'
import hold from '../../server/reviewedQualityHold.json'
import { internalPreview } from '../../server/internalPreview'
const catalogs = vi.hoisted(() => ({
  automated: {} as Record<string, unknown>,
  original: { 'fixture-internal': { canonicalUrl: 'https://codepen.io/fixture/pen/INT123' } },
  reconstructed: {},
}))
vi.mock('../../server/automatedPreviewCatalog.json', () => ({ default: catalogs.automated }))
vi.mock('../../server/internalPreviewCatalog.json', () => ({ default: catalogs.original }))
vi.mock('../../server/reconstructedPreviewCatalog.json', () => ({
  default: catalogs.reconstructed,
}))
import {
  claimSelfHosting,
  reportSelfHosting,
  publishSelfHosting,
  bootstrapSelfHosting,
} from '../../server/selfHosting'
const hash = (v: string | Uint8Array) => createHash('sha256').update(v).digest('hex'),
  version = 'a'.repeat(20),
  proofSha256 = 'b'.repeat(64),
  preparationBaseCommit = 'c'.repeat(40),
  now = '2026-12-09T00:00:00.000Z'
let migrated: ReturnType<typeof createMigratedDatabase>
function seed(
  options: {
    suffix?: string
    status?: 'draft' | 'published' | 'unpublished'
    candidateStatus?: string
    queued?: boolean
    slug?: string
    pen?: string
  } = {},
) {
  const suffix = options.suffix ?? 'one',
    id = 'candidate-self-' + suffix,
    source = 'source-self-' + suffix,
    entry = 'entry-self-' + suffix,
    slug = options.slug ?? 'fixture-self-' + suffix,
    pen = options.pen ?? 'ABC' + suffix.replace(/[^A-Za-z0-9]/g, ''),
    canonical = 'https://codepen.io/fixture/pen/' + pen,
    status = options.status ?? 'draft',
    metadata = {
      untouched: { owner: 'keep' },
      ...(options.queued === false
        ? {}
        : { selfHosting: { required: true, state: 'queued', attempts: 0 } }),
    }
  migrated.sqlite
    .prepare(
      "INSERT INTO sources(id,type,url,canonical_url,creator_name,license_code,first_seen_at,created_at,updated_at) VALUES (?,'codepen',?,?,'fixture','MIT',?,?,?)",
    )
    .run(source, canonical, canonical, now, now, now)
  migrated.sqlite
    .prepare(
      'INSERT INTO candidates(id,source_id,status,metadata_json,deduplication_key,created_at,updated_at) VALUES(?,?,?,?,?,?,?)',
    )
    .run(
      id,
      source,
      options.candidateStatus ?? 'analyzing',
      JSON.stringify(metadata),
      'codepen:fixture/' + pen,
      now,
      now,
    )
  migrated.sqlite
    .prepare(
      "INSERT INTO animation_entries(id,candidate_id,source_id,slug,title,summary,search_text,content_origin,preview_kind,status,difficulty,runtime_verified,published_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'original-pen','codepen',?,'beginner',0,?,?,?)",
    )
    .run(
      entry,
      id,
      source,
      slug,
      'New local preview',
      'Sample',
      'sample',
      status,
      status === 'published' ? now : null,
      now,
      now,
    )
  migrated.sqlite
    .prepare(
      'INSERT INTO codepen_refs(id,animation_entry_id,pen_key,pen_id,creator_slug,canonical_url,embed_url,last_verified_at) VALUES(?,?,?,?,?,?,?,?)',
    )
    .run(
      'ref-' + suffix,
      entry,
      'fixture/' + pen,
      pen,
      'fixture',
      canonical,
      'https://codepen.io/fixture/embed/' + pen,
      now,
    )
  return { id, entry, slug, canonical }
}
function state(id: string) {
  const row = migrated.sqlite
    .prepare('SELECT metadata_json,version,status FROM candidates WHERE id=?')
    .get(id)!
  return { ...row, metadata: JSON.parse(String(row.metadata_json)) }
}
function entry(id: string) {
  return migrated.sqlite
    .prepare(
      'SELECT status,published_at,runtime_verified,preview_kind FROM animation_entries WHERE id=?',
    )
    .get(id)!
}
function env(asset?: (request: Request) => Promise<Response>) {
  return {
    DB: migrated.d1,
    ASSETS: {
      fetch: vi.fn(asset ?? (async () => new Response('missing', { status: 404 }))),
    } as unknown as Fetcher,
  }
}
async function claimed(target: ReturnType<typeof seed>, e = env(), runId = crypto.randomUUID()) {
  const response = await claimSelfHosting(JSON.stringify({ runId, limit: 5 }), e),
    claim = response.targets.find((t) => t.candidateId === target.id)
  expect(claim).toBeDefined()
  return claim!
}
function deploy(
  target: ReturnType<typeof seed>,
  sourceCandidateVersion: number,
  html = '<!doctype html><html><body>Actual own code</body></html>',
) {
  const assets = {
      '/index.html': html,
      '/main.js': 'document.body.dataset.running="true"',
      '/LICENSE.txt': 'MIT fixture',
    },
    files = Object.entries(assets).map(([path, text]) => ({
      path,
      sha256: hash(text),
      bytes: Buffer.byteLength(text),
    })),
    artifactSha256 = hash(JSON.stringify(files))
  catalogs.automated[target.slug] = {
    version,
    canonicalUrl: target.canonical,
    origins: [],
    entryDocument: 'index',
    files: files.map((f) => f.path),
    publicationProof: {
      artifactSha256,
      proofSha256,
      commit: preparationBaseCommit,
      sourceCandidateVersion,
      files,
    },
  }
  return {
    assets,
    artifactSha256,
    fetch: async (request: Request) => {
      expect(request.method).toBe('GET')
      expect(request.redirect).toBe('manual')
      const p = new URL(request.url).pathname.slice(
          ('/runtime/' + target.slug + '/' + version).length,
        ),
        text = assets[p as keyof typeof assets]
      return text === undefined ? new Response('missing', { status: 404 }) : new Response(text)
    },
  }
}
async function ready(target: ReturnType<typeof seed>, e = env(), html?: string) {
  const c = await claimed(target, e),
    deployment = deploy(target, c.candidateVersion, html),
    report = await reportSelfHosting(
      JSON.stringify({
        candidateId: target.id,
        candidateVersion: c.candidateVersion,
        leaseToken: c.leaseToken,
        state: 'ready',
        version,
        artifactSha256: deployment.artifactSha256,
        proofSha256,
        commit: preparationBaseCommit,
      }),
      e,
    )
  return { c, deployment, report }
}
beforeEach(() => {
  migrated = createMigratedDatabase()
  for (const k of Object.keys(catalogs.automated)) delete catalogs.automated[k]
})
afterEach(() => migrated.sqlite.close())
describe('서명 라우터 뒤 자체 실행 큐·배포 게이트 계약', () => {
  it('품질 보류된 동일 버전에서만 재구성 공개하고 원 검수 사유를 보존한다', async () => {
    const item = hold.items.find((x) => Object.hasOwn(rebuilds, x.slug))!
    const { slug, canonicalUrl, previousTitle } = item
    const r = rebuilds[slug as keyof typeof rebuilds]
    const t = seed({ slug, candidateStatus: 'approved' })
    migrated.sqlite
      .prepare(
        'UPDATE sources SET canonical_url=? WHERE id=(SELECT source_id FROM candidates WHERE id=?)',
      )
      .run(canonicalUrl, t.id)
    migrated.sqlite
      .prepare('UPDATE codepen_refs SET canonical_url=? WHERE animation_entry_id=?')
      .run(canonicalUrl, t.entry)
    const v = r.publicationProof.sourceCandidateVersion
    const review = { policyId: hold.policyId, reason: 'SOURCE_AND_RUNTIME_VERIFICATION_REQUIRED' }
    migrated.sqlite.prepare('UPDATE candidates SET version=?,metadata_json=? WHERE id=?').run(
      v,
      JSON.stringify({
        qualityReview: review,
        selfHosting: {
          state: 'blocked',
          required: true,
          attempts: 1,
          entryId: t.entry,
          slug,
          canonicalUrl,
          candidateVersion: v - 1,
          failureCode: r.failureCode,
        },
      }),
      t.id,
    )
    const payload = JSON.stringify({
      reconstructionSlug: slug,
      version: r.version,
      proofSha256: r.publicationProof.proofSha256,
    })
    const e = env(async (req) => new Response(readFileSync('public' + new URL(req.url).pathname)))
    await expect(publishSelfHosting(payload, e)).rejects.toMatchObject({
      code: 'REBUILD_TARGET_CHANGED',
    })
    migrated.sqlite
      .prepare('UPDATE animation_entries SET title=? WHERE id=?')
      .run(previousTitle, t.entry)
    expect((await publishSelfHosting(payload, e)).items[0]).toMatchObject({ slug, published: true })
    expect(state(t.id).metadata).toMatchObject({
      resolvedQualityReview: {
        ...review,
        resolution: 'verified-reconstruction',
        version: r.version,
      },
    })
  })
  it('대화상자 수정은 지정된 공개 증거만 교체하고 원래 실패 기록을 유지한다', async () => {
    const slug = 'pen-01mb0dz16rwszagxqwtrbnp1y3'
    const r = rebuilds[slug]
    const t = seed({ slug })
    const db = migrated.sqlite
    db.prepare(
      'UPDATE sources SET canonical_url=? WHERE id=(SELECT source_id FROM candidates WHERE id=?)',
    ).run(r.canonicalUrl, t.id)
    db.prepare('UPDATE codepen_refs SET canonical_url=? WHERE animation_entry_id=?').run(
      r.canonicalUrl,
      t.entry,
    )
    db.prepare(
      "UPDATE animation_entries SET status='published',runtime_verified=1,published_at=updated_at WHERE id=?",
    ).run(t.entry)
    const originalConversion = { state: 'blocked', failureCode: r.failureCode, runId: 'original' }
    const setProof = (proofSha256: string) =>
      db
        .prepare("UPDATE candidates SET status='approved',version=4,metadata_json=? WHERE id=?")
        .run(
          JSON.stringify({
            selfHosting: {
              state: 'published',
              kind: 'authored',
              required: true,
              attempts: 1,
              entryId: t.entry,
              slug,
              canonicalUrl: r.canonicalUrl,
              candidateVersion: 4,
              version: 'df4f9f40847e80561c3a',
              proofSha256,
              originalConversion,
            },
          }),
          t.id,
        )
    const payload = JSON.stringify({
      reconstructionSlug: slug,
      version: r.version,
      proofSha256: r.publicationProof.proofSha256,
    })
    const e = env(async (req) => new Response(readFileSync('public' + new URL(req.url).pathname)))
    setProof('0'.repeat(64))
    await expect(publishSelfHosting(payload, e)).rejects.toMatchObject({
      code: 'REBUILD_TARGET_CHANGED',
    })
    setProof('ad766197d2bfb5cdf0b8a1ef5b574dc8cd8ed033d3270db31f0f6f03adfe631c')
    expect((await publishSelfHosting(payload, e)).items[0]).toMatchObject({
      slug,
      published: false,
      alreadyPublished: true,
      version: r.version,
    })
    const result = db.prepare('SELECT metadata_json FROM candidates WHERE id=?').get(t.id) as {
      metadata_json: string
    }
    expect(JSON.parse(result.metadata_json).selfHosting).toMatchObject({
      originalConversion,
      version: r.version,
    })
    expect((await publishSelfHosting(payload, e)).items).toHaveLength(0)
  })
  it('재구성은 배포 파일과 보류 버전이 일치하는 초안만 공개하고 재시도와 공개 중지를 보존한다', async () => {
    const [slug, r] = Object.entries(rebuilds)[0]!
    const t = seed({ slug })
    migrated.sqlite
      .prepare(
        'UPDATE sources SET canonical_url=? WHERE id=(SELECT source_id FROM candidates WHERE id=?)',
      )
      .run(r.canonicalUrl, t.id)
    migrated.sqlite
      .prepare('UPDATE codepen_refs SET canonical_url=? WHERE animation_entry_id=?')
      .run(r.canonicalUrl, t.entry)
    const v = r.publicationProof.sourceCandidateVersion
    const setVersion = (value: number) =>
      migrated.sqlite.prepare('UPDATE candidates SET version=?,metadata_json=? WHERE id=?').run(
        value,
        JSON.stringify({
          selfHosting: {
            state: 'blocked',
            required: true,
            attempts: 1,
            entryId: t.entry,
            slug,
            canonicalUrl: r.canonicalUrl,
            candidateVersion: value,
            failureCode: r.failureCode,
          },
        }),
        t.id,
      )
    const payload = JSON.stringify({
      reconstructionSlug: slug,
      version: r.version,
      proofSha256: r.publicationProof.proofSha256,
    })
    const e = env(async (req) => new Response(readFileSync('public' + new URL(req.url).pathname)))
    expect(internalPreview(slug, r.canonicalUrl)).toBeNull()
    setVersion(v + 1)
    await expect(publishSelfHosting(payload, e)).rejects.toMatchObject({
      code: 'REBUILD_TARGET_CHANGED',
    })
    setVersion(v)
    await expect(
      publishSelfHosting(
        payload,
        env(async () => new Response('tampered')),
      ),
    ).rejects.toMatchObject({ code: 'SELF_HOSTING_DEPLOYED_ASSET_HASH_MISMATCH' })
    expect(entry(t.entry).status).toBe('draft')
    expect((await publishSelfHosting(payload, e)).items[0]).toMatchObject({ slug, published: true })
    expect(state(t.id).metadata.selfHosting).toMatchObject({
      state: 'published',
      kind: 'authored',
      referenceStatus: 'not-verified',
      originalConversion: { failureCode: r.failureCode },
    })
    expect(internalPreview(slug, r.canonicalUrl, r.version)).toMatchObject({
      reconstruction: { label: '재구성 예제' },
    })
    expect(await publishSelfHosting(payload, e)).toEqual({ items: [], skipped: true })
    migrated.sqlite
      .prepare("UPDATE animation_entries SET status='unpublished',published_at=NULL WHERE id=?")
      .run(t.entry)
    expect(await publishSelfHosting(payload, e)).toEqual({ items: [], skipped: true })
    expect(entry(t.entry).status).toBe('unpublished')
  })
  it('실행 증거가 있어도 내용에 맞는 제목을 만들 수 없는 기본 제목은 공개하지 않는다', async () => {
    const t = seed()
    migrated.sqlite
      .prepare('UPDATE animation_entries SET title=? WHERE id=?')
      .run('CodePen Embedded', t.entry)
    const r = await ready(t)
    await expect(
      publishSelfHosting(JSON.stringify({ candidateIds: [t.id] }), env(r.deployment.fetch)),
    ).rejects.toThrow('MEANINGFUL_TITLE_REQUIRED')
    expect(entry(t.entry).status).toBe('draft')
  })
  it('기본 Hello World 제목은 실제 코드의 회전 도형 제목으로 바꾸고 원래 제목을 보존한다', async () => {
    const t = seed()
    migrated.sqlite
      .prepare('UPDATE animation_entries SET title=? WHERE id=?')
      .run('Hello World', t.entry)
    const r = await ready(
      t,
      env(),
      '<title>Hello World</title><style>@keyframes spin{to{transform:rotate(1turn)}} .circle{animation:spin 1s infinite}</style><div class="circle"></div>',
    )
    await publishSelfHosting(JSON.stringify({ candidateIds: [t.id] }), env(r.deployment.fetch))
    const title = migrated.sqlite
      .prepare('SELECT title,original_title FROM animation_entries WHERE id=?')
      .get(t.entry)!
    expect(title.original_title).toBe('Hello World')
    expect(title.title).toMatch(/회전하는 CSS/)
  })
  it('공개 Worker의 파일 검증 예산 때문에 요청당 한 항목만 받는다', async () => {
    await expect(
      publishSelfHosting(JSON.stringify({ candidateIds: ['one', 'two'] }), env()),
    ).rejects.toMatchObject({ status: 400, code: 'SELF_HOSTING_INVALID_CANDIDATE_IDS' })
  })
  it('같은 실행은 실패 항목을 즉시 다시 lease하지 않는다', async () => {
    const t = seed(),
      c = await claimed(t, env(), 'self-test')
    await reportSelfHosting(
      JSON.stringify({
        ...c,
        state: 'failed',
        failureCode: 'NETWORK_TIMEOUT',
        failureDetail: 'timeout',
      }),
      env(),
    )
    expect(
      (await claimSelfHosting(JSON.stringify({ runId: 'self-test', limit: 1 }), env())).targets,
    ).toEqual([])
    expect(
      (await claimSelfHosting(JSON.stringify({ runId: 'next-run', limit: 1 }), env())).targets,
    ).toHaveLength(1)
  })
  it('신규 analyzing/draft의 lease를 CAS로 한 번만 주고 다른 metadata를 보존한다', async () => {
    const t = seed(),
      e = env(),
      results = await Promise.all([
        claimSelfHosting(JSON.stringify({ runId: 'a', limit: 1 }), e),
        claimSelfHosting(JSON.stringify({ runId: 'b', limit: 1 }), e),
      ]),
      targets = results.flatMap((r) => r.targets)
    expect(targets).toHaveLength(1)
    expect(targets[0]).toMatchObject({
      candidateId: t.id,
      candidateVersion: 2,
      alreadyPublished: false,
      canonicalUrl: t.canonical,
    })
    expect(state(t.id).metadata.untouched).toEqual({ owner: 'keep' })
    expect(state(t.id).metadata.selfHosting.attempts).toBe(1)
    expect(Date.parse(targets[0]!.leaseExpiresAt) - Date.now()).toBeGreaterThan(7190000)
    expect(entry(t.entry).status).toBe('draft')
  })
  it('ready 보고는 비공개이며 입력 버전/ready CAS버전과 preparation base commit을 분리한다', async () => {
    const t = seed(),
      r = await ready(t),
      s = state(t.id)
    expect(r.report).toMatchObject({ state: 'ready', published: false, candidateVersion: 3 })
    expect(s.metadata.selfHosting).toMatchObject({
      sourceCandidateVersion: 2,
      readyCandidateVersion: 3,
      candidateVersion: 3,
      commit: preparationBaseCommit,
    })
    expect(entry(t.entry)).toMatchObject({ status: 'draft', runtime_verified: 0 })
    await expect(
      reportSelfHosting(
        JSON.stringify({
          candidateId: t.id,
          leaseToken: r.c.leaseToken,
          candidateVersion: 2,
          state: 'ready',
        }),
        env(),
      ),
    ).rejects.toMatchObject({ status: 409 })
  })
  it('배포된 모든 파일 SHA를 검증한 뒤에만 공개하며 DB preview_kind는 그대로 둔다', async () => {
    const t = seed(),
      r = await ready(t),
      e = env(r.deployment.fetch),
      out = await publishSelfHosting(JSON.stringify({ candidateIds: [t.id] }), e)
    expect(out.items[0]).toMatchObject({
      published: true,
      alreadyPublished: false,
      runtimeVerified: true,
      browserVerificationPerformedByThisEndpoint: false,
    })
    expect(e.ASSETS.fetch).toHaveBeenCalledTimes(3)
    expect(entry(t.entry)).toMatchObject({
      status: 'published',
      runtime_verified: 1,
      preview_kind: 'codepen',
    })
    expect(state(t.id).status).toBe('approved')
    expect(state(t.id).metadata.untouched).toEqual({ owner: 'keep' })
  })
  it('새 자체 실행 공개 시 코드 분류와 기본 제목을 함께 저장한다', async () => {
    const t = seed()
    migrated.sqlite
      .prepare("UPDATE animation_entries SET title='CodePen Embed AbC1234' WHERE id=?")
      .run(t.entry)
    const r = await ready(
      t,
      env(),
      '<title>CodePen Embedded</title><div class="loader"></div><style>@keyframes spin{} .loader{animation:spin 1s infinite}</style>',
    )
    await publishSelfHosting(JSON.stringify({ candidateIds: [t.id] }), env(r.deployment.fetch))
    expect(
      migrated.sqlite
        .prepare('SELECT title,original_title FROM animation_entries WHERE id=?')
        .get(t.entry),
    ).toMatchObject({ title: 'CSS 로딩 애니메이션', original_title: 'CodePen Embed AbC1234' })
    expect(state(t.id).metadata.codeClassification).toMatchObject({
      section: 'loading',
      basis: 'code-structure-inference',
      titleChanged: true,
    })
    expect(
      migrated.sqlite
        .prepare(
          "SELECT t.key FROM entry_tags et JOIN tags t ON t.id=et.tag_id WHERE et.animation_entry_id=? AND t.axis='section'",
        )
        .all(t.entry),
    ).toEqual([{ key: 'loading' }])
  })
  it('기존 공개 예제는 숨기거나 published_at을 바꾸지 않고 교체·검증한다', async () => {
    const t = seed({ status: 'published', candidateStatus: 'approved' }),
      r = await ready(t),
      before = entry(t.entry).published_at,
      out = await publishSelfHosting(
        JSON.stringify({ candidateIds: [t.id] }),
        env(r.deployment.fetch),
      )
    expect(out.items[0]).toMatchObject({
      alreadyPublished: true,
      published: false,
      runtimeVerified: true,
    })
    expect(entry(t.entry).published_at).toBe(before)
  })
  it('미배포·잘못된 proof·누락 asset·다른 SHA를 공개 성공으로 처리하지 않는다', async () => {
    const t = seed(),
      r = await ready(t)
    delete catalogs.automated[t.slug]
    await expect(
      publishSelfHosting(JSON.stringify({ candidateIds: [t.id] }), env()),
    ).rejects.toThrow('ARTIFACT_NOT_DEPLOYED')
    deploy(t, 999)
    await expect(
      publishSelfHosting(JSON.stringify({ candidateIds: [t.id] }), env()),
    ).rejects.toThrow('DEPLOYED_PROOF_MISMATCH')
    deploy(t, 2)
    await expect(
      publishSelfHosting(JSON.stringify({ candidateIds: [t.id] }), env()),
    ).rejects.toThrow('ASSET_MISSING')
    await expect(
      publishSelfHosting(
        JSON.stringify({ candidateIds: [t.id] }),
        env(async () => new Response('wrong bytes')),
      ),
    ).rejects.toThrow('ASSET_HASH_MISMATCH')
    expect(entry(t.entry).status).toBe('draft')
    expect(state(t.id).metadata.selfHosting.state).toBe('ready')
    expect(r.c.candidateVersion).toBe(2)
  })
  it('만료 lease를 새토큰으로 회수하고 stale token/version 보고를 거절한다', async () => {
    const t = seed(),
      a = await claimed(t),
      s = state(t.id)
    s.metadata.selfHosting.leaseExpiresAt = '2000-01-01T00:00:00Z'
    migrated.sqlite
      .prepare('UPDATE candidates SET metadata_json=? WHERE id=?')
      .run(JSON.stringify(s.metadata), t.id)
    const b = await claimed(t)
    expect(b.leaseToken).not.toBe(a.leaseToken)
    expect(b.candidateVersion).toBe(3)
    await expect(
      reportSelfHosting(
        JSON.stringify({
          candidateId: t.id,
          leaseToken: a.leaseToken,
          candidateVersion: a.candidateVersion,
          state: 'blocked',
          failureCode: 'TEST_BLOCKED',
          failureDetail: 'old',
        }),
        env(),
      ),
    ).rejects.toThrow('STALE_LEASE')
  })
  it('failed는 재시도 큐, blocked는 자동 claim 대상이 아니다', async () => {
    const t = seed(),
      c = await claimed(t)
    await reportSelfHosting(
      JSON.stringify({
        candidateId: t.id,
        leaseToken: c.leaseToken,
        candidateVersion: c.candidateVersion,
        state: 'failed',
        failureCode: 'NETWORK_TIMEOUT',
        failureDetail: 'transient',
      }),
      env(),
    )
    const again = await claimed(t)
    await reportSelfHosting(
      JSON.stringify({
        candidateId: t.id,
        leaseToken: again.leaseToken,
        candidateVersion: again.candidateVersion,
        state: 'blocked',
        failureCode: 'SOURCE_RATE_LIMITED',
        failureDetail: 'Do not retry denied origin',
      }),
      env(),
    )
    expect(
      (await claimSelfHosting(JSON.stringify({ runId: 'c', limit: 5 }), env())).targets,
    ).toHaveLength(0)
    expect(entry(t.entry).status).toBe('draft')
  })
  it('공개중지/rejected 후보를 claim하거나 다시 공개하지 않는다', async () => {
    const unpublished = seed({ suffix: 'off', status: 'unpublished' }),
      rejected = seed({ suffix: 'reject', candidateStatus: 'rejected' })
    expect((await claimSelfHosting(JSON.stringify({ runId: 'x' }), env())).targets).toHaveLength(0)
    await expect(
      publishSelfHosting(JSON.stringify({ candidateIds: [unpublished.id] }), env()),
    ).rejects.toThrow('NOT_ELIGIBLE')
    await expect(
      publishSelfHosting(JSON.stringify({ candidateIds: [rejected.id] }), env()),
    ).rejects.toThrow('NOT_ELIGIBLE')
  })
  it('ASSETS검증 중 공개중지 또는 후보버전이 바뀌면 transaction CAS는 되살리지 않는다', async () => {
    const t = seed(),
      r = await ready(t)
    let changed = false
    const e = env(async (req) => {
      if (!changed) {
        changed = true
        migrated.sqlite
          .prepare("UPDATE animation_entries SET status='unpublished',published_at=NULL WHERE id=?")
          .run(t.entry)
      }
      return r.deployment.fetch(req)
    })
    await expect(publishSelfHosting(JSON.stringify({ candidateIds: [t.id] }), e)).rejects.toThrow(
      'CAS_CONFLICT',
    )
    expect(entry(t.entry)).toMatchObject({
      status: 'unpublished',
      published_at: null,
      runtime_verified: 0,
    })
    expect(state(t.id).status).toBe('analyzing')
  })
  it('bootstrap는 현재 공개 CodePen만 큐에 넣고 스냅샷/중지/이미 큐 항목은 건드리지 않는다', async () => {
    const t = seed({ status: 'published', candidateStatus: 'approved', queued: false }),
      off = seed({ suffix: 'off', status: 'unpublished', queued: false }),
      internal = seed({
        suffix: 'int',
        status: 'published',
        queued: false,
        slug: 'fixture-internal',
        pen: 'INT123',
      }),
      e = env(),
      b = JSON.stringify({
        items: [
          { slug: t.slug, canonicalUrl: t.canonical },
          { slug: off.slug, canonicalUrl: off.canonical },
          { slug: internal.slug, canonicalUrl: internal.canonical },
        ],
      }),
      r = await bootstrapSelfHosting(b, e)
    expect(r.items.map((i) => i.queued)).toEqual([true, false, false])
    expect(state(t.id).metadata.selfHosting).toMatchObject({
      required: true,
      state: 'queued',
      attempts: 0,
    })
    expect(entry(t.entry).status).toBe('published')
    expect((await bootstrapSelfHosting(b, e)).items[0]?.queued).toBe(false)
  })
})

describe('자체실행 공개 재시도와 민감한 실패문구', () => {
  it('동일 공개요청 재시도는 파일을 다시 확인하고 version/timestamp/공개횟수를 바꾸지 않는다', async () => {
    const t = seed(),
      r = await ready(t),
      e = env(r.deployment.fetch),
      request = JSON.stringify({ candidateIds: [t.id] })
    await publishSelfHosting(request, e)
    const before = state(t.id),
      publishedAt = entry(t.entry).published_at,
      out = await publishSelfHosting(request, e)
    expect(out.items[0]).toMatchObject({
      idempotent: true,
      published: false,
      alreadyPublished: true,
      runtimeVerified: true,
    })
    expect(state(t.id).version).toBe(before.version)
    expect(entry(t.entry).published_at).toBe(publishedAt)
    expect(e.ASSETS.fetch).toHaveBeenCalledTimes(6)
    migrated.sqlite
      .prepare("UPDATE animation_entries SET status='unpublished',published_at=NULL WHERE id=?")
      .run(t.entry)
    await expect(publishSelfHosting(request, e)).rejects.toThrow('NOT_ELIGIBLE')
    expect(entry(t.entry).status).toBe('unpublished')
  })
  it('leaseToken·원문code·secret가 들어간 failureDetail을 metadata에 보관하지 않는다', async () => {
    const t = seed(),
      c = await claimed(t),
      secret = 'private-fixture-secret',
      raw = '<script>private raw source()</script> ' + c.leaseToken + ' ' + secret
    await reportSelfHosting(
      JSON.stringify({
        candidateId: t.id,
        leaseToken: c.leaseToken,
        candidateVersion: c.candidateVersion,
        state: 'blocked',
        failureCode: 'SOURCE_RATE_LIMITED',
        failureDetail: raw,
      }),
      env(),
    )
    const saved = state(t.id).metadata.selfHosting
    expect(saved.failureDetail).toContain('SOURCE_RATE_LIMITED')
    expect(saved.failureDetail).not.toContain(secret)
    expect(saved.failureDetail).not.toContain(c.leaseToken)
    expect(saved.failureDetail).not.toContain('<script>')
    expect(saved.leaseToken).toBeNull()
  })
  it('ASSETS확인 중 candidate.version 또는 다른metadata가 바뀌면 공개하지 않는다', async () => {
    const t = seed(),
      r = await ready(t)
    let changed = false
    const e = env(async (request) => {
      if (!changed) {
        changed = true
        migrated.sqlite.prepare('UPDATE candidates SET version=version+1 WHERE id=?').run(t.id)
      }
      return r.deployment.fetch(request)
    })
    await expect(publishSelfHosting(JSON.stringify({ candidateIds: [t.id] }), e)).rejects.toThrow(
      'CAS_CONFLICT',
    )
    expect(entry(t.entry)).toMatchObject({ status: 'draft', runtime_verified: 0 })
  })
})

describe('배포된 index canonical redirect 회귀', () => {
  it.each([
    ['pen-01m9fs34knhhtcx3zz482g6be2', 'PwWbyXr'],
    ['pen-01m9g8r5gjpfaepkv1aaptv4r1', 'dPpgJOa'],
    ['pen-01m9g8r63h99thj283s59135f2', 'QwKPxZN'],
    ['pen-01m9g8r6nf0vmc8y5dvgjn316x', 'ByLEVgo'],
  ])(
    '구형 ID 미지원 보류만 한 번 재검사하며 접근 차단은 재시도하지 않는다 (%s)',
    async (slug, pen) => {
      const t = seed({ pen, slug }),
        old = state(t.id).metadata
      t.canonical = 'https://codepen.io/anon/pen/' + pen
      migrated.sqlite
        .prepare(
          'UPDATE sources SET url=?,canonical_url=? WHERE id=(SELECT source_id FROM candidates WHERE id=?)',
        )
        .run(t.canonical, t.canonical, t.id)
      migrated.sqlite
        .prepare('UPDATE codepen_refs SET canonical_url=? WHERE animation_entry_id=?')
        .run(t.canonical, t.entry)
      old.selfHosting = {
        required: true,
        state: 'blocked',
        attempts: 1,
        failureCode: 'LEGACY_SOURCE_REQUIRES_APPROVED_IMPORT',
      }
      migrated.sqlite
        .prepare('UPDATE candidates SET metadata_json=? WHERE id=?')
        .run(JSON.stringify(old), t.id)
      const first = await claimed(t)
      expect(state(t.id).metadata.selfHosting).toMatchObject({
        state: 'leased',
        reviewedPolicyRevision: 'D089-public-legacy-srcdoc-v1',
        reviewedPreviousFailure: 'LEGACY_SOURCE_REQUIRES_APPROVED_IMPORT',
      })
      await reportSelfHosting(
        JSON.stringify({
          candidateId: t.id,
          candidateVersion: first.candidateVersion,
          leaseToken: first.leaseToken,
          state: 'blocked',
          failureCode: 'LEGACY_SOURCE_REQUIRES_APPROVED_IMPORT',
          failureDetail: 'Fixture held after the policy retry.',
        }),
        env(),
      )
      expect(
        (await claimSelfHosting(JSON.stringify({ runId: 'second-policy-check' }), env())).targets,
      ).toHaveLength(0)
      const blocked = seed({ suffix: 'blocked', pen: 'Stop123' }),
        m = state(blocked.id).metadata
      m.selfHosting = {
        required: true,
        state: 'blocked',
        attempts: 1,
        failureCode: 'SOURCE_ACCESS_BLOCKED',
      }
      migrated.sqlite
        .prepare('UPDATE candidates SET metadata_json=? WHERE id=?')
        .run(JSON.stringify(m), blocked.id)
      expect(
        (await claimSelfHosting(JSON.stringify({ runId: 'blocked-policy-check' }), env())).targets,
      ).toHaveLength(0)
    },
  )
  it('검증된 재구성으로 공개된 예제를 원본 확보 보류와 구분하되 DB 원본 실패는 보존한다', async () => {
    const t = seed({ status: 'published' }),
      original = state(t.id).metadata
    original.selfHosting = {
      required: true,
      state: 'blocked',
      attempts: 1,
      failureCode: 'LEGACY_SOURCE_REQUIRES_APPROVED_IMPORT',
    }
    migrated.sqlite
      .prepare('UPDATE candidates SET metadata_json=? WHERE id=?')
      .run(JSON.stringify(original), t.id)
    Reflect.set(catalogs.reconstructed, t.slug, {
      canonicalUrl: t.canonical,
      version: 'verified-reconstruction',
    })
    try {
      const result = await readSelfHostingSummary(migrated.d1)
      expect(result.counts).toMatchObject({ reconstructed: 1, blocked: 0 })
      expect(result.items.find((x) => x.id === t.id)).toMatchObject({
        state: 'reconstructed',
        originalConversionState: 'blocked',
        failureCode: null,
      })
      expect(state(t.id).metadata).toEqual(original)
      Reflect.set(catalogs.reconstructed, t.slug, {
        canonicalUrl: 'https://codepen.io/other/pen/wrong',
      })
      expect((await readSelfHostingSummary(migrated.d1)).counts.blocked).toBe(1)
    } finally {
      Reflect.deleteProperty(catalogs.reconstructed, t.slug)
    }
  })
  it('공개 중지 항목은 변환 실패와 별도로 제외 표시한다', async () => {
    seed({ status: 'unpublished' })
    expect((await readSelfHostingSummary(migrated.d1)).counts.unpublished).toBe(1)
  })
  it.each(['SNAPSHOT_NATIVE_PROOF_REQUIRED', 'SNAPSHOT_EMPTY_RENDER', 'SNAPSHOT_UNSAFE_HTML'])(
    '명시적으로 검토한 canonical의 수선된 의미 검사만 한 정책당 한 번 재시도한다 (%s)',
    async (failureCode) => {
      const slug = 'pen-01m9csrz5c5mwr0vp6hbynz57y',
        canonical = 'https://codepen.io/anon/pen/01a115c6-2235-71a3-bc94-f3382c71065e',
        t = seed({ slug })
      migrated.sqlite
        .prepare(
          'UPDATE sources SET canonical_url=? WHERE id=(SELECT source_id FROM candidates WHERE id=?)',
        )
        .run(canonical, t.id)
      migrated.sqlite
        .prepare('UPDATE codepen_refs SET canonical_url=? WHERE animation_entry_id=?')
        .run(canonical, t.entry)
      const initial = state(t.id).metadata
      initial.selfHosting = { required: true, state: 'blocked', attempts: 1, failureCode }
      migrated.sqlite
        .prepare('UPDATE candidates SET metadata_json=? WHERE id=?')
        .run(JSON.stringify(initial), t.id)
      const c = await claimed(t)
      expect(state(t.id).metadata.selfHosting).toMatchObject({
        state: 'leased',
        reviewedPolicyRevision: 'D087-native-static-v1',
        reviewedPreviousFailure: failureCode,
      })
      await reportSelfHosting(
        JSON.stringify({
          candidateId: t.id,
          candidateVersion: c.candidateVersion,
          leaseToken: c.leaseToken,
          state: 'blocked',
          failureCode,
          failureDetail: 'still held',
        }),
        env(),
      )
      expect(
        (await claimSelfHosting(JSON.stringify({ runId: crypto.randomUUID() }), env())).targets,
      ).toEqual([])
    },
  )
  it.each([
    [
      'pen-01m9csrj51vwbfcrdcbgz6tdyg',
      'https://codepen.io/editor/chriscoyier/pen/019c824b-dc8e-715f-8263-4fbc4a7ca47d',
      'BARE_MODULE_SPECIFIER_UNSUPPORTED',
    ],
    [
      'pen-01m9csqy4r7fsmae7jv0c7t55w',
      'https://codepen.io/editor/chriscoyier/pen/01a0491c-a395-70aa-94d1-3470ca6318fa',
      'EXTERNAL_RESOURCE_NOT_BUNDLED',
    ],
    [
      'pen-01madhy6rezzbcvegbsrb8t8n0',
      'https://codepen.io/editor/anon/pen/019ff341-f6c6-791f-8edd-e6043b80a6cf',
      'SNAPSHOT_NATIVE_PROOF_REQUIRED',
    ],
  ])('기능·패킷을 검수한 %s만 한 번 다시 검사한다', async (slug, canonical, failureCode) => {
    const t = seed({ slug })
    migrated.sqlite
      .prepare(
        'UPDATE sources SET canonical_url=? WHERE id=(SELECT source_id FROM candidates WHERE id=?)',
      )
      .run(canonical, t.id)
    migrated.sqlite
      .prepare('UPDATE codepen_refs SET canonical_url=? WHERE animation_entry_id=?')
      .run(canonical, t.entry)
    const initial = state(t.id).metadata
    initial.selfHosting = { required: true, state: 'blocked', attempts: 1, failureCode }
    migrated.sqlite
      .prepare('UPDATE candidates SET metadata_json=? WHERE id=?')
      .run(JSON.stringify(initial), t.id)
    const c = await claimed(t)
    expect(state(t.id).metadata.selfHosting).toMatchObject({
      state: 'leased',
      reviewedPolicyRevision:
        failureCode === 'SNAPSHOT_NATIVE_PROOF_REQUIRED'
          ? 'D087-tooltip-v4'
          : 'D087-native-static-v2',
      reviewedPreviousFailure: failureCode,
    })
    await reportSelfHosting(
      JSON.stringify({
        candidateId: t.id,
        candidateVersion: c.candidateVersion,
        leaseToken: c.leaseToken,
        state: 'blocked',
        failureCode,
        failureDetail: 'still held',
      }),
      env(),
    )
    expect(
      (await claimSelfHosting(JSON.stringify({ runId: crypto.randomUUID() }), env())).targets,
    ).toEqual([])
  })
  it.each([
    ['SOURCE_ACCESS_BLOCKED', false],
    ['SOURCE_RATE_LIMITED', false],
    ['PUBLIC_RAW_ACCESS_REQUIRED', false],
    ['UNAPPROVED_REDIRECT_ORIGIN', false],
    ['EXTERNAL_RESOURCE_NOT_BUNDLED', true],
  ])(
    'v2도 접근 제한·다른 canonical은 재시도하지 않는다 (%s, mismatch=%s)',
    async (failureCode, mismatch) => {
      const slug = 'pen-01m9csqy4r7fsmae7jv0c7t55w',
        canonical = mismatch
          ? 'https://codepen.io/other/pen/01a0491c-a395-70aa-94d1-3470ca6318fa'
          : 'https://codepen.io/editor/chriscoyier/pen/01a0491c-a395-70aa-94d1-3470ca6318fa',
        t = seed({ slug })
      migrated.sqlite
        .prepare(
          'UPDATE sources SET canonical_url=? WHERE id=(SELECT source_id FROM candidates WHERE id=?)',
        )
        .run(canonical, t.id)
      migrated.sqlite
        .prepare('UPDATE codepen_refs SET canonical_url=? WHERE animation_entry_id=?')
        .run(canonical, t.entry)
      const initial = state(t.id).metadata
      initial.selfHosting = { required: true, state: 'blocked', attempts: 1, failureCode }
      migrated.sqlite
        .prepare('UPDATE candidates SET metadata_json=? WHERE id=?')
        .run(JSON.stringify(initial), t.id)
      expect(
        (await claimSelfHosting(JSON.stringify({ runId: crypto.randomUUID() }), env())).targets,
      ).toEqual([])
      expect(state(t.id).metadata.selfHosting.attempts).toBe(1)
    },
  )
  it.each([
    'PUBLIC_RAW_ACCESS_REQUIRED',
    'SOURCE_ACCESS_BLOCKED',
    'SOURCE_RATE_LIMITED',
    'UNAPPROVED_REDIRECT_ORIGIN',
  ])('수선 정책에 등록된 예제도 접근 제한을 재시도하지 않는다 (%s)', async (failureCode) => {
    const slug = 'pen-01m9csrz5c5mwr0vp6hbynz57y',
      canonical = 'https://codepen.io/anon/pen/01a115c6-2235-71a3-bc94-f3382c71065e',
      t = seed({ slug })
    migrated.sqlite
      .prepare(
        'UPDATE sources SET canonical_url=? WHERE id=(SELECT source_id FROM candidates WHERE id=?)',
      )
      .run(canonical, t.id)
    migrated.sqlite
      .prepare('UPDATE codepen_refs SET canonical_url=? WHERE animation_entry_id=?')
      .run(canonical, t.entry)
    const initial = state(t.id).metadata
    initial.selfHosting = { required: true, state: 'blocked', attempts: 1, failureCode }
    migrated.sqlite
      .prepare('UPDATE candidates SET metadata_json=? WHERE id=?')
      .run(JSON.stringify(initial), t.id)
    expect(
      (await claimSelfHosting(JSON.stringify({ runId: crypto.randomUUID() }), env())).targets,
    ).toEqual([])
    expect(state(t.id).metadata.selfHosting.attempts).toBe(1)
  })
  it.each([false, true])(
    'ASSETS canonical index 이후에도 최종SHA를필수대조한다(tampered=%s)',
    async (tampered) => {
      const t = seed(),
        r = await ready(t),
        prefix = '/runtime/' + t.slug + '/' + version
      const e = env(async (req: Request) => {
        const pathname = new URL(req.url).pathname
        if (pathname === prefix + '/index.html')
          return new Response(null, { status: 307, headers: { Location: prefix + '/' } })
        if (pathname === prefix + '/')
          return new Response(
            tampered ? 'SPA fallback wrong bytes' : r.deployment.assets['/index.html'],
          )
        return r.deployment.fetch(req)
      })
      const action = publishSelfHosting(JSON.stringify({ candidateIds: [t.id] }), e)
      if (tampered) {
        await expect(action).rejects.toThrow('DEPLOYED_ASSET_HASH_MISMATCH')
        expect(entry(t.entry).status).toBe('draft')
      } else
        expect((await action).items[0]).toMatchObject({ published: true, runtimeVerified: true })
    },
  )
})
