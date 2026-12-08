// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { acceptReviewedClip, clipReviewFor } from '../../scripts/reviewed-clip-boundaries.mjs'
const report = JSON.parse(
  readFileSync('../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V6_BEHAVIOR.json', 'utf8'),
)
const sliderReport = JSON.parse(
  readFileSync('../../docs/evidence/SELF_HOSTED_VISUAL_CLIP_REVIEW_V1.json', 'utf8'),
)
describe('자동차 장면의 장식 actor 경계', () => {
  it('앞 보고서가 다른 아티팩트이면 정확히 일치하는 장면 보고서를 선택한다', () => {
    const row = report.items.find((r) => r.slug === 'bulk-01m36m7722mc98a3qy622pdjz4')
    expect(clipReviewFor([sliderReport, report], row)).toBe(report)
    expect(clipReviewFor([sliderReport, report], { ...row, version: 'wrong' }).complete).toBe(false)
  })
  it('원본과 결합한 실제 모션·전체 장면 크기 및 텍스트/컨트롤 부재를 요구한다', () => {
    for (const row of report.items.filter((r) => r.slug === 'bulk-01m36m7722mc98a3qy622pdjz4')) {
      const viewport = { width: row.width, height: row.height },
        current = { ...row.geometry.before, hasReadableContent: false }
      expect(acceptReviewedClip(report, row, viewport, current)).not.toBeNull()
      expect(
        acceptReviewedClip(report, row, viewport, { ...current, hasReadableContent: true }),
      ).toBeNull()
      expect(
        acceptReviewedClip(report, row, viewport, {
          ...current,
          scene: { ...current.scene, layoutWidth: '9999px' },
        }),
      ).toBeNull()
      expect(
        acceptReviewedClip(report, { ...row, artifactSha256: 'wrong' }, viewport, current),
      ).toBeNull()
      const staticScene = {
        ...report,
        items: report.items.map((r) => ({
          ...r,
          geometry: { ...r.geometry, after: r.geometry.before },
        })),
      }
      expect(acceptReviewedClip(staticScene, row, viewport, current)).toBeNull()
    }
  })
})
