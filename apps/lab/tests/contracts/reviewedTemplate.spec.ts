// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMigratedDatabase } from './database'
import {
  applyReviewedTemplateDisposition,
  emptyTemplatePolicy,
  verifyEmptyTemplateSource,
} from '../../server/reviewedTemplate'

const request = JSON.stringify({ policyId: emptyTemplatePolicy.id })
afterEach(() => vi.unstubAllGlobals())
function fixture() {
  const { sqlite, d1 } = createMigratedDatabase()
  sqlite
    .prepare('UPDATE sources SET canonical_url=? WHERE id=?')
    .run(emptyTemplatePolicy.canonicalUrl, 'src-basic-1')
  sqlite
    .prepare(
      `UPDATE candidates SET status='analyzing',metadata_json=? WHERE id='candidate-legacy-01'`,
    )
    .run(
      JSON.stringify({
        untouched: true,
        selfHosting: { state: 'blocked', attempts: 1, failureCode: 'SNAPSHOT_EMPTY_RENDER' },
      }),
    )
  sqlite
    .prepare("UPDATE animation_entries SET slug=? WHERE id='entry-basic-1'")
    .run(emptyTemplatePolicy.slug)
  sqlite
    .prepare("UPDATE codepen_refs SET canonical_url=? WHERE animation_entry_id='entry-basic-1'")
    .run(emptyTemplatePolicy.canonicalUrl)
  const status = () =>
    sqlite.prepare("SELECT status FROM animation_entries WHERE id='entry-basic-1'").get()!.status
  return { sqlite, d1, status }
}
describe('D-087 빈 템플릿의 출처 결합 비공개 처리', () => {
  it('검증한 한 템플릿만 soft unpublish하고 출처·원문·감사 이력을 보존한다', async () => {
    const f = fixture(),
      verify = vi.fn(async () => true)
    try {
      expect(await applyReviewedTemplateDisposition(request, f.d1, verify)).toMatchObject({
        unpublished: true,
        alreadyApplied: false,
      })
      expect(f.status()).toBe('unpublished')
      expect(
        f.sqlite.prepare("SELECT COUNT(*) n FROM sources WHERE id='src-basic-1'").get()!.n,
      ).toBe(1)
      const decision = f.sqlite
        .prepare(
          "SELECT decision,reason_code,actor_email_hash FROM review_decisions WHERE target_id='entry-basic-1'",
        )
        .get()!
      expect(decision).toMatchObject({ decision: 'unpublish', reason_code: 'empty-template' })
      expect(decision.actor_email_hash).toMatch(/^[a-f0-9]{64}$/)
      expect(await applyReviewedTemplateDisposition(request, f.d1, verify)).toMatchObject({
        alreadyApplied: true,
      })
      expect(verify).toHaveBeenCalledTimes(1)
      expect(
        f.sqlite
          .prepare("SELECT COUNT(*) n FROM review_decisions WHERE target_id='entry-basic-1'")
          .get()!.n,
      ).toBe(1)
      const metadata = JSON.parse(
        String(
          f.sqlite
            .prepare("SELECT metadata_json FROM candidates WHERE id='candidate-legacy-01'")
            .get()!.metadata_json,
        ),
      )
      expect(metadata.untouched).toBe(true)
      expect(metadata.selfHosting.reviewedSourceSignature).toBe(emptyTemplatePolicy.sourceSignature)
    } finally {
      f.sqlite.close()
    }
  })
  it('원문이 바뀌면 운영 상태를 바꾸지 않는다', async () => {
    const f = fixture()
    try {
      await expect(
        applyReviewedTemplateDisposition(request, f.d1, async () => {
          throw Error('SOURCE_CHANGED')
        }),
      ).rejects.toThrow('SOURCE_CHANGED')
      expect(f.status()).toBe('published')
      expect(
        f.sqlite
          .prepare("SELECT COUNT(*) n FROM review_decisions WHERE target_id='entry-basic-1'")
          .get()!.n,
      ).toBe(0)
    } finally {
      f.sqlite.close()
    }
  })
  it.each(['version', 'canonical'])('검사 중 %s가 바뀌면 CAS로 중지한다', async (change) => {
    const f = fixture()
    try {
      await expect(
        applyReviewedTemplateDisposition(request, f.d1, async () => {
          if (change === 'version')
            f.sqlite
              .prepare("UPDATE candidates SET version=version+1 WHERE id='candidate-legacy-01'")
              .run()
          else
            f.sqlite
              .prepare(
                "UPDATE sources SET canonical_url='https://codepen.io/other/pen/changed' WHERE id='src-basic-1'",
              )
              .run()
          return true
        }),
      ).rejects.toThrow('CAS_CONFLICT')
      expect(f.status()).toBe('published')
    } finally {
      f.sqlite.close()
    }
  })
  it('요청이 다른 Entry나 source URL을 선택할 수 없다', async () => {
    const f = fixture(),
      verify = vi.fn(async () => true)
    try {
      await expect(
        applyReviewedTemplateDisposition(
          JSON.stringify({ policyId: emptyTemplatePolicy.id, slug: 'other' }),
          f.d1,
          verify,
        ),
      ).rejects.toThrow('INVALID_REQUEST')
      expect(verify).not.toHaveBeenCalled()
      expect(f.status()).toBe('published')
    } finally {
      f.sqlite.close()
    }
  })
  it.each([403, 429, 302])(
    '원문 HTTP%s에서 뒤따르는 파일이나 redirect를 요청하지 않는다',
    async (status) => {
      const fetch = vi.fn(async () => new Response('blocked', { status }))
      vi.stubGlobal('fetch', fetch)
      await expect(verifyEmptyTemplateSource()).rejects.toThrow('SOURCE_HTTP_' + status)
      expect(fetch).toHaveBeenCalledTimes(1)
      expect(fetch.mock.calls[0]?.[1]).toMatchObject({ credentials: 'omit', redirect: 'manual' })
    },
  )
  it('크기가 같아도 SHA가 다른 원문을 거절한다', async () => {
    const fetch = vi.fn(async () => new Response('x'.repeat(emptyTemplatePolicy.files[0].bytes)))
    vi.stubGlobal('fetch', fetch)
    await expect(verifyEmptyTemplateSource()).rejects.toThrow('SOURCE_CHANGED')
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
