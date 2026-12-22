// @vitest-environment node
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { createMigratedDatabase } from './database'
const mocks = vi.hoisted(() => ({ snapshot: vi.fn() }))
vi.mock('../../server/internalPreview', () => ({
  internalCodeFiles: mocks.snapshot,
  internalPreview: () => null,
}))
import {
  enrichPublishedCodeMetadata,
  listCodeMetadataQueue,
  classificationPaths,
} from '../../server/codeMetadata'
import { PublicRepository } from '../../server/public'
import { ExamplesRepository, parseExampleFilters } from '../../server/examples'

let db: ReturnType<typeof createMigratedDatabase>
let target: { id: string; candidate_id: string; slug: string; title: string; canonical_url: string }
const html =
  '<title>CodePen Embedded</title><div class="loader"></div><style>@keyframes spin{} .loader{animation:spin 1s infinite}</style>'
function environment(response = html) {
  return {
    DB: db.d1,
    ASSETS: { fetch: vi.fn(async () => new Response(response)) } as unknown as Fetcher,
  }
}
function saved() {
  return db.sqlite
    .prepare(
      'SELECT title,original_title,status,runtime_verified FROM animation_entries WHERE id=?',
    )
    .get(target.id)!
}
beforeEach(() => {
  db = createMigratedDatabase()
  target = db.sqlite
    .prepare(
      "SELECT e.id,e.candidate_id,e.slug,e.title,s.canonical_url FROM animation_entries e JOIN sources s ON s.id=e.source_id WHERE e.status='published' LIMIT 1",
    )
    .get() as typeof target
  db.sqlite
    .prepare(
      "UPDATE animation_entries SET title='CodePen Embed AbC1234',original_title=NULL WHERE id=?",
    )
    .run(target.id)
  db.sqlite
    .prepare("UPDATE candidates SET metadata_json='{}',status='approved' WHERE id=?")
    .run(target.candidate_id)
  db.sqlite.prepare('DELETE FROM entry_tags WHERE animation_entry_id=?').run(target.id)
  db.sqlite.prepare('DELETE FROM candidate_tags WHERE candidate_id=?').run(target.candidate_id)
  mocks.snapshot.mockImplementation((slug: string, canonical: string) =>
    slug === target.slug && canonical === target.canonical_url
      ? { version: 'v1', files: ['/index.html'] }
      : null,
  )
})
afterEach(() => db.sqlite.close())
describe('확보한 코드의 분류·제목 보강 계약', () => {
  it.each([
    ['내가 붙인 제목', 'v1', false],
    ['https://codepen.io/author/pen/abcdefg', 'v1', true],
    ['내가 붙인 제목', 'changed-runtime', true],
  ])(
    'v1 구조 분류는 제목 정책만 바뀌었다고 일괄 재작성하지 않는다: %s/%s',
    async (title, version, queued) => {
      db.sqlite.prepare('UPDATE animation_entries SET title=? WHERE id=?').run(title, target.id)
      db.sqlite
        .prepare('UPDATE candidates SET metadata_json=? WHERE id=?')
        .run(
          JSON.stringify({ codeClassification: { classifier: 'code-structure-v1', version } }),
          target.candidate_id,
        )
      const env = environment()
      const items = (await listCodeMetadataQueue('{}', env)).items
      expect(items.some((i) => i.slug === target.slug)).toBe(queued)
      const result = await enrichPublishedCodeMetadata(JSON.stringify({ slug: target.slug }), env)
      expect(result.changed).toBe(queued)
      expect(env.ASSETS.fetch).toHaveBeenCalledTimes(queued ? 1 : 0)
    },
  )
  it('파일이 많아도 HTML을 우선 분석하고 임의 제목 입력은 받지 않는다', async () => {
    expect(
      classificationPaths([
        '/assets/a.js',
        '/assets/b.js',
        '/assets/c.js',
        '/assets/d.js',
        '/assets/e.js',
        '/assets/f.js',
        '/index.html',
      ]),
    ).toContain('/index.html')
    const env = environment()
    await expect(
      enrichPublishedCodeMetadata(JSON.stringify({ slug: target.slug, title: '외부 제목' }), env),
    ).rejects.toMatchObject({ status: 400 })
    await expect(listCodeMetadataQueue('[]', env)).rejects.toMatchObject({ status: 400 })
    expect(env.ASSETS.fetch).not.toHaveBeenCalled()
  })
  it('공개 상태를 유지하고 기본 제목·검색·필터·홈 집계를 함께 보강한다', async () => {
    const before = saved()
    const result = await enrichPublishedCodeMetadata(
      JSON.stringify({ slug: target.slug }),
      environment(),
    )
    expect(result).toMatchObject({ changed: true, titleChanged: true, section: 'loading' })
    expect(saved()).toMatchObject({
      title: 'CSS 로딩 애니메이션',
      original_title: 'CodePen Embed AbC1234',
      status: before.status,
      runtime_verified: before.runtime_verified,
    })
    const list = await new ExamplesRepository(db.d1).list(
      parseExampleFilters(
        new URL('https://test.invalid/api/v1/examples?section=loading&technology=css'),
      ),
    )
    expect(list.items.some((item) => item.slug === target.slug)).toBe(true)
    const discovery = await new PublicRepository(db.d1).discovery()
    expect(discovery.categories.find((c) => c.key === 'loading')?.count).toBeGreaterThan(0)
    expect(discovery.categories.reduce((n, c) => n + c.count, 0)).toBe(discovery.totalCount)
  })
  it('그래픽·아트가 집계되고 해당 카테고리 링크로 조회된다', async () => {
    await enrichPublishedCodeMetadata(
      JSON.stringify({ slug: target.slug }),
      environment('<svg class="flower"><circle/><path/></svg>'),
    )
    const list = await new ExamplesRepository(db.d1).list(
      parseExampleFilters(new URL('https://test.invalid/api/v1/examples?category=graphics')),
    )
    expect(list.items.map((x) => x.slug)).toContain(target.slug)
    const discovery = await new PublicRepository(db.d1).discovery()
    expect(discovery.categories.find((c) => c.key === 'graphics')).toMatchObject({
      label: '그래픽·아트',
      count: 1,
    })
  })
  it('관리자가 작성한 제목과 확정 카테고리는 덮어쓰지 않는다', async () => {
    db.sqlite
      .prepare("UPDATE animation_entries SET title='내가 붙인 제목' WHERE id=?")
      .run(target.id)
    db.sqlite
      .prepare(
        "INSERT INTO entry_tags(animation_entry_id,tag_id,source,confidence,confirmed) VALUES(?,'tag-section-card','admin',1,1)",
      )
      .run(target.id)
    await enrichPublishedCodeMetadata(JSON.stringify({ slug: target.slug }), environment())
    expect(saved().title).toBe('내가 붙인 제목')
    expect(
      db.sqlite
        .prepare(
          "SELECT t.key FROM entry_tags et JOIN tags t ON t.id=et.tag_id WHERE et.animation_entry_id=? AND t.axis='section'",
        )
        .all(target.id),
    ).toEqual([{ key: 'card' }])
  })
  it('같은 코드 버전은 재처리하지 않고 대기열에서도 제외한다', async () => {
    const env = environment()
    expect((await listCodeMetadataQueue('{}', env)).items).toContainEqual({ slug: target.slug })
    await enrichPublishedCodeMetadata(JSON.stringify({ slug: target.slug }), env)
    expect(
      await enrichPublishedCodeMetadata(JSON.stringify({ slug: target.slug }), env),
    ).toMatchObject({ changed: false, reason: 'ALREADY_CLASSIFIED' })
    expect(env.ASSETS.fetch).toHaveBeenCalledTimes(1)
    expect((await listCodeMetadataQueue('{}', env)).items).not.toContainEqual({ slug: target.slug })
  })
  it('공개 중지·미확보·파일 실패는 제목이나 태그를 변경하지 않는다', async () => {
    const env = environment()
    mocks.snapshot.mockReturnValue(null)
    await expect(
      enrichPublishedCodeMetadata(JSON.stringify({ slug: target.slug }), env),
    ).rejects.toMatchObject({ code: 'CODE_METADATA_INTERNAL_SOURCE_REQUIRED' })
    expect(saved().title).toBe('CodePen Embed AbC1234')
    db.sqlite
      .prepare("UPDATE animation_entries SET status='unpublished',published_at=NULL WHERE id=?")
      .run(target.id)
    await expect(
      enrichPublishedCodeMetadata(JSON.stringify({ slug: target.slug }), env),
    ).rejects.toMatchObject({ status: 404 })
  })
  it('코드를 읽는 사이 변경된 예제는 CAS로 보호한다', async () => {
    const env = environment()
    env.ASSETS.fetch = vi.fn(async () => {
      db.sqlite
        .prepare("UPDATE animation_entries SET title='새 관리자 제목' WHERE id=?")
        .run(target.id)
      db.sqlite
        .prepare('UPDATE candidates SET version=version+1 WHERE id=?')
        .run(target.candidate_id)
      return new Response(html)
    }) as Fetcher['fetch']
    await expect(
      enrichPublishedCodeMetadata(JSON.stringify({ slug: target.slug }), env),
    ).rejects.toMatchObject({ code: 'CODE_METADATA_CAS_CONFLICT' })
    expect(saved().title).toBe('새 관리자 제목')
    expect(
      db.sqlite.prepare('SELECT * FROM entry_tags WHERE animation_entry_id=?').all(target.id),
    ).toEqual([])
  })
})

describe('운영 카탈로그의 버전에 한정한 재검수', () => {
  const hero = 'pen-01m9fs33ch2vvx3y52fs74aqaa'
  const version = '0ef14f1f03b14a3f8cde'
  function fixture(slug: string, version: string, title: string) {
    db.sqlite
      .prepare('UPDATE animation_entries SET slug=?,title=?,runtime_verified=1 WHERE id=?')
      .run(slug, title, target.id)
    db.sqlite
      .prepare('UPDATE candidates SET metadata_json=? WHERE id=?')
      .run(
        JSON.stringify({ codeClassification: { classifier: 'code-structure-v2', version } }),
        target.candidate_id,
      )
    mocks.snapshot.mockReturnValue({ version, files: ['/index.html'] })
  }
  it('기존 v2도 해당 버전이면 한 번만 다시 분류하고 검토한 히어로만 확정한다', async () => {
    fixture(hero, version, '히어로 테스트')
    const env = environment()
    expect((await listCodeMetadataQueue('{}', env)).items.some((i) => i.slug === hero)).toBe(true)
    const body = JSON.stringify({ slug: hero })
    expect(await enrichPublishedCodeMetadata(body, env)).toMatchObject({
      changed: true,
      section: 'hero',
      titleChanged: false,
    })
    expect(await enrichPublishedCodeMetadata(body, env)).toMatchObject({ changed: false })
    expect(
      db.sqlite
        .prepare(
          "SELECT confirmed FROM entry_tags et JOIN tags t ON t.id=et.tag_id WHERE animation_entry_id=? AND t.key='hero'",
        )
        .get(target.id),
    ).toMatchObject({ confirmed: 1 })
  })
  it('관리자가 이미 확정한 분류를 유지한다', async () => {
    fixture(hero, version, '히어로 테스트')
    db.sqlite
      .prepare(
        "INSERT INTO entry_tags (animation_entry_id,tag_id,source,confidence,confirmed) SELECT ?,id,'admin',1,1 FROM tags WHERE axis='section' AND key='image'",
      )
      .run(target.id)
    await enrichPublishedCodeMetadata(JSON.stringify({ slug: hero }), environment())
    expect(
      db.sqlite
        .prepare(
          "SELECT t.key FROM entry_tags et JOIN tags t ON t.id=et.tag_id WHERE animation_entry_id=? AND t.axis='section'",
        )
        .all(target.id),
    ).toEqual([{ key: 'image' }])
  })
  it('새 버전에 과거 히어로 결정을 재사용하지 않는다', async () => {
    fixture(hero, 'changed', '히어로 테스트')
    expect(
      await enrichPublishedCodeMetadata(JSON.stringify({ slug: hero }), environment()),
    ).toMatchObject({ changed: false })
  })
  it.each([
    ['here you go', '두 손가락으로 확대하는 제목'],
    ['새 이름', '새 이름'],
  ])('검수 당시 제목만 교정한다 %s', async (title, expected) => {
    const slug = 'pen-01m9csrj51vwbfcrdcbgz6tdyg'
    fixture(slug, '331a66ed85f1dc20246d', title!)
    await enrichPublishedCodeMetadata(JSON.stringify({ slug }), environment())
    expect(saved().title).toBe(expected)
  })
})
