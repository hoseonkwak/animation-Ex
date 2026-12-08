// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  renderTerminalTemplate,
  repairTerminalTemplate,
} from '../../scripts/native-terminal-controls.mjs'

describe('원본 터미널의 eval 없는 정적 템플릿', () => {
  it('원본 버튼·빈 칸·점 표시와 footer를 생성한다', () => {
    const result = renderTerminalTemplate({
      data: [
        { val: 'C1', dots: 2 },
        { val: false, dots: 0 },
      ],
    })
    expect(result).toContain("class='pad-btn' key='C1'>C1")
    expect(result.match(/class='pad-btn__sqr'/g)).toHaveLength(2)
    expect(result).toContain("<div class='pad-btn--blnk'></div>")
    expect(result).toContain('pad-actn-clr')
    expect(result).toContain('terminal-load-bar')
  })
  it('동적 데이터는 이스케이프하고 반복 크기를 제한한다', () => {
    expect(renderTerminalTemplate({ data: [{ val: '<script>', dots: 0 }] })).not.toContain(
      '<script>',
    )
    expect(() => renderTerminalTemplate({ data: Array(65).fill({ val: false }) })).toThrow(
      'INVALID_TERMINAL_TEMPLATE_DATA',
    )
  })
  it('지정한 template 컴파일 한 줄만 바꾸고 구조가 다르면 거절한다', () => {
    const input =
      'var terminalTpl = "original";var PanelView = Backbone.View.extend({initialize(){this.template = _.template(this.opts.template);}}); originalGameLogic();'
    const output = repairTerminalTemplate(input)
    expect(output).not.toContain('_.template(this.opts.template)')
    expect(output).toContain('originalGameLogic()')
    expect(output).toContain('renderTerminalTemplate')
    expect(() => repairTerminalTemplate('unrelated source')).toThrow(
      'TERMINAL_TEMPLATE_SOURCE_CHANGED',
    )
  })
})
