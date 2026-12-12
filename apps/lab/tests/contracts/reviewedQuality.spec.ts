// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createMigratedDatabase } from './database'
import { applyReviewedQualityHold, reviewedQualityPolicy } from '../../server/reviewedQuality'

function fixture() {
  const f = createMigratedDatabase(),
    item = reviewedQualityPolicy.items[0]!
  f.sqlite
    .prepare("UPDATE sources SET canonical_url=? WHERE id='src-basic-1'")
    .run(item.canonicalUrl)
  f.sqlite
    .prepare("UPDATE codepen_refs SET canonical_url=? WHERE animation_entry_id='entry-basic-1'")
    .run(item.canonicalUrl)
  f.sqlite
    .prepare(
      "UPDATE animation_entries SET slug=?,title=?,runtime_verified=0 WHERE id='entry-basic-1'",
    )
    .run(item.slug, item.previousTitle)
  f.sqlite.prepare("UPDATE candidates SET metadata_json=? WHERE id='candidate-legacy-01'").run(
    JSON.stringify({
      keep: 'original evidence',
      selfHosting: { state: 'blocked', attempts: 1, failureCode: 'PUBLIC_RAW_ACCESS_REQUIRED' },
    }),
  )
  return {
    ...f,
    item,
    request: JSON.stringify({ policyId: reviewedQualityPolicy.policyId, slug: item.slug }),
  }
}
describe('D090 검증이 끝나지 않은 기존 공개 예제의 검수 복귀', () => {
  it('정확한 48개 목록만 되돌리고 원문·실패 증거를 보존하며 재실행은 멱등이다', async () => {
    const f = fixture()
    try {
      expect(reviewedQualityPolicy.items).toHaveLength(48)
      expect(await applyReviewedQualityHold(f.request, f.d1)).toMatchObject({
        held: true,
        alreadyApplied: false,
      })
      expect(await applyReviewedQualityHold(f.request, f.d1)).toMatchObject({
        alreadyApplied: true,
      })
      expect(
        f.sqlite.prepare("SELECT status FROM animation_entries WHERE id='entry-basic-1'").get()!
          .status,
      ).toBe('draft')
      expect(
        f.sqlite
          .prepare("SELECT COUNT(*) n FROM review_decisions WHERE target_id='entry-basic-1'")
          .get()!.n,
      ).toBe(1)
      const root = JSON.parse(
        String(
          f.sqlite
            .prepare("SELECT metadata_json FROM candidates WHERE id='candidate-legacy-01'")
            .get()!.metadata_json,
        ),
      )
      expect(root.keep).toBe('original evidence')
      expect(root.selfHosting).toEqual({
        state: 'blocked',
        attempts: 1,
        failureCode: 'PUBLIC_RAW_ACCESS_REQUIRED',
      })
    } finally {
      f.sqlite.close()
    }
  })
  it.each(['title', 'source', 'verified', 'lease'])(
    '%s가 바뀐 항목은 조용히 비공개하지 않는다',
    async (change) => {
      const f = fixture()
      try {
        if (change === 'title')
          f.sqlite
            .prepare(
              "UPDATE animation_entries SET title='New owner title' WHERE id='entry-basic-1'",
            )
            .run()
        if (change === 'source')
          f.sqlite
            .prepare(
              "UPDATE sources SET canonical_url='https://codepen.io/other/pen/abcdefg' WHERE id='src-basic-1'",
            )
            .run()
        if (change === 'verified')
          f.sqlite
            .prepare("UPDATE animation_entries SET runtime_verified=1 WHERE id='entry-basic-1'")
            .run()
        if (change === 'lease')
          f.sqlite
            .prepare(
              "UPDATE candidates SET metadata_json='{" +
                '"selfHosting":{"state":"leased"}}' +
                "' WHERE id='candidate-legacy-01'",
            )
            .run()
        await expect(applyReviewedQualityHold(f.request, f.d1)).rejects.toThrow(/QUALITY_HOLD_/)
        expect(
          f.sqlite.prepare("SELECT status FROM animation_entries WHERE id='entry-basic-1'").get()!
            .status,
        ).toBe('published')
      } finally {
        f.sqlite.close()
      }
    },
  )
  it('정책 밖 slug와 추가 필드를 거절한다', async () => {
    const f = fixture()
    try {
      await expect(
        applyReviewedQualityHold(
          JSON.stringify({ policyId: reviewedQualityPolicy.policyId, slug: 'other' }),
          f.d1,
        ),
      ).rejects.toThrow('OUT_OF_SCOPE')
      await expect(
        applyReviewedQualityHold(
          JSON.stringify({
            policyId: reviewedQualityPolicy.policyId,
            slug: f.item.slug,
            force: true,
          }),
          f.d1,
        ),
      ).rejects.toThrow('INVALID_REQUEST')
    } finally {
      f.sqlite.close()
    }
  })
})
