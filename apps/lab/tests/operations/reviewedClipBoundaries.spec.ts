// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { acceptReviewedClip } from '../../scripts/reviewed-clip-boundaries.mjs'
const report = JSON.parse(
  readFileSync('../../docs/evidence/SELF_HOSTED_VISUAL_CLIP_REVIEW_V1.json', 'utf8'),
)
describe('의도된 비활성 슬라이드·마스크의 실제 경계', () => {
  it('정확한 아티팩트와 두 번의 전환 및 현재 컨트롤 경계를 요구한다', () => {
    for (const row of report.items.filter(
      (r) => r.run === 1 && r.slug !== 'bulk-01m48w6z2kqpveq98hfbg773s6',
    )) {
      const viewport = { width: row.width, height: row.height }
      expect(acceptReviewedClip(report, row, viewport, row.geometry.before)).not.toBeNull()
      expect(
        acceptReviewedClip(
          report,
          { ...row, artifactSha256: 'changed' },
          viewport,
          row.geometry.before,
        ),
      ).toBeNull()
      expect(
        acceptReviewedClip(report, row, viewport, {
          ...row.geometry.before,
          controls: [{ x: -20, y: 0, width: 100, height: 20 }],
        }),
      ).toBeNull()
      const failed = {
        ...report,
        items: report.items.map((r) =>
          r.slug === row.slug ? { ...r, blockedRequests: ['external'] } : r,
        ),
      }
      expect(acceptReviewedClip(failed, row, viewport, row.geometry.before)).toBeNull()
      expect(
        acceptReviewedClip({ ...report, complete: false }, row, viewport, row.geometry.before),
      ).toBeNull()
    }
  })
  it('실제로 잘렸던 메시지의 overflow:hidden을 예외로 허용하지 않는다', () => {
    const row = report.items[0]
    expect(acceptReviewedClip(report, row, row, row.geometry.before)).toBeNull()
  })
})
