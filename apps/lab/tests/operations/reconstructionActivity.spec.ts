// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { reconstructionActivityPassed } from '../../scripts/reconstruction-activity.mjs'

describe('재구성의 실제 변화 판정', () => {
  const stationary = {
    activity: 0,
    inputActivity: 0,
    scrollActivity: 0,
    interaction: 'no-actionable-target',
    scrollEvidence: { before: 0, after: 600, changedStyles: 0 },
  }
  it('시간 경과나 실제 입력에 따른 변화는 인정한다', () => {
    expect(reconstructionActivityPassed({ ...stationary, activity: 0.01 })).toBe(true)
    expect(
      reconstructionActivityPassed({
        ...stationary,
        inputActivity: 0.01,
        interaction: 'observed-input-probe',
      }),
    ).toBe(true)
  })
  it('정적인 페이지를 스크롤하거나 버튼을 눌렀다는 사실만으로 통과시키지 않는다', () => {
    expect(reconstructionActivityPassed({ ...stationary, scrollActivity: 0.9 })).toBe(false)
    expect(
      reconstructionActivityPassed({
        ...stationary,
        scrollActivity: 0.9,
        interaction: 'observed-input-probe',
      }),
    ).toBe(false)
    expect(reconstructionActivityPassed({ ...stationary, inputActivity: 0.9 })).toBe(false)
  })
  it('스크롤 뒤 실제 스타일 애니메이션과 화면 변화가 함께 있어야 한다', () => {
    expect(
      reconstructionActivityPassed({
        ...stationary,
        scrollActivity: 0.2,
        scrollEvidence: { before: 0, after: 600, changedStyles: 4 },
      }),
    ).toBe(true)
    expect(
      reconstructionActivityPassed({
        ...stationary,
        scrollActivity: 0.2,
        scrollEvidence: { before: 0, after: 0, changedStyles: 4 },
      }),
    ).toBe(false)
  })
})
