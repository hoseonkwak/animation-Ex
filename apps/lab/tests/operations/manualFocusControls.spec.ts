// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairManualFocusControls } from '../../scripts/manual-focus-controls.mjs'

describe('교차 출처 sandbox의 사용자 직접 초점', () => {
  it('입력과 textarea의 자동 초점만 제거하고 나머지 입력 동작을 보존한다', () => {
    const input =
      '<input class="search" autofocus=""><textarea rows="3" autofocus></textarea><script>onInput()</script>'
    const output = repairManualFocusControls(input)
    expect(output).toBe(
      '<input class="search"><textarea rows="3"></textarea><script>onInput()</script>',
    )
  })
  it('다른 속성과 레이블에는 간섭하지 않고 예상과 다른 원본은 실패시킨다', () => {
    expect(() => repairManualFocusControls('<div data-autofocus="yes">autofocus</div>')).toThrow(
      'AUTOFOCUS_SOURCE_CHANGED',
    )
  })
})
