// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  repairSlidingTabControls,
  repairMaterialTabControls,
  repairMaterialTabNavigation,
} from '../../scripts/native-tab-controls.mjs'

describe('원본 탭 UI의 좁은 범위 수선', () => {
  it('누락된 page 참조와 사라진 Typekit loader만 수선한다', () => {
    const input = `<script src="https://use.typekit.net/vzf4zus.js"></script><script>section = $('.section'), page.css({}); keepTabs()</script>`
    const output = repairSlidingTabControls(input)
    expect(output).not.toContain('use.typekit.net')
    expect(output).toContain("page = $('.page'),")
    expect(output).toContain('keepTabs()')
    expect(() => repairSlidingTabControls('unrelated')).toThrow('SLIDING_TABS_SOURCE_CHANGED')
  })

  const material =
    '<head></head><a class="tabbed-section__selector-tab-3">Tab 3</a><img src="http://thecatapi.com/api/images/get?format=src&amp;type=gif" alt="cat"><script>$(element)[0].addEventListener(\'click\', function () { keepTabs() })</script>'

  it('기존 샘플 v1 출력의 클릭 코드는 변경하지 않는다', () => {
    const output = repairMaterialTabControls(material)
    expect(output).toContain('data:image/svg+xml,')
    expect(output).not.toContain('thecatapi.com')
    expect(output).not.toContain('preventDefault')
    expect(output).toContain('keepTabs()')
  })

  it('새 v2만 탭 클릭의 기본 이동을 막고 기존 핸들러를 유지한다', () => {
    const output = repairMaterialTabNavigation(material)
    expect(output).toContain('event.preventDefault(); keepTabs()')
    expect(() => repairMaterialTabNavigation('unrelated')).toThrow(
      'MATERIAL_TAB_LISTENER_SOURCE_CHANGED',
    )
  })
})
