// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  repairSvgTranslationUnits,
  repairFoundiconsStylesheet,
} from '../../scripts/existing-controls-small-repairs.mjs'

describe('기존 controls의 작은 구문 오류 수선', () => {
  it('SVG transform 단위만 수정하고 정상 CSS와 JavaScript는 그대로 둔다', () => {
    const input =
      '<style>.box{transform:translate(0.5px 0.5px)}</style><g transform="translate(0.5px 0.5px)"><path/></g><script>openChat()</script>'
    const output = repairSvgTranslationUnits(input)
    expect(output).toContain('<g transform="translate(0.5 0.5)">')
    expect(output).toContain('.box{transform:translate(0.5px 0.5px)}')
    expect(output).toContain('openChat()')
    expect(() => repairSvgTranslationUnits('unrelated')).toThrow('SVG_TRANSLATION_SOURCE_CHANGED')
  })
  it('SVG를 stylesheet로 잘못 읽는 링크만 제거하고 정상 아이콘 CSS를 보존한다', () => {
    const input =
      '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/foundicons/3.0.0/foundation-icons.css"><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/foundicons/3.0.0/svgs/fi-list.svg"><script>dragMenu()</script>'
    const output = repairFoundiconsStylesheet(input)
    expect(output).not.toContain('fi-list.svg')
    expect(output).toContain('foundation-icons.css')
    expect(output).toContain('dragMenu()')
    expect(() => repairFoundiconsStylesheet('unrelated')).toThrow(
      'FOUNDICONS_STYLESHEET_SOURCE_CHANGED',
    )
  })
})
