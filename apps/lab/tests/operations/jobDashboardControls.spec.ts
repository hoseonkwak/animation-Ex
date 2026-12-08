// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairJobDashboardControls } from '../../scripts/job-dashboard-controls.mjs'

describe('잡서치 원본의 상세 페이지 왕복', () => {
  it('랜덤 외부 이미지 대신 자체 SVG를 쓰고 닫기의 미정의 변수만 제거한다', () => {
    const source =
      '<input autofocus=""><script>const url = `https://unsplash.it/640/425?image=${number}`; jobBg.style.background = bg; openDetail(); jobBg.style.background = bg;</script>'
    const result = repairJobDashboardControls(source)
    expect(result).not.toContain('autofocus')
    expect(result).not.toContain('unsplash.it')
    expect(result).toContain('data:image/svg+xml,')
    expect(result.match(/jobBg.style.background = bg;/g)).toHaveLength(1)
    expect(result).toContain('openDetail(); jobBg.style.background = "";')
  })
  it('다른 원본에는 묵시적으로 적용하지 않는다', () => {
    expect(() => repairJobDashboardControls('<input autofocus>')).toThrow(
      'JOB_DASHBOARD_SOURCE_CHANGED',
    )
  })
})
