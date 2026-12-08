// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairModernCssControls } from '../../scripts/modern-css-controls.mjs'

describe('완전한 인라인 CSS 예제의 사라진 보조 파일', () => {
  it('로컬 prefix/reset/normalize만 제외하고 앱 CSS·JS와 유효한 CDN을 보존한다', () => {
    const input =
      '<link href="reset.css"><script src="prefixfree.min.js"></script><style>@import url(prefixes.css);@import "normalize.css";.card{transform:rotate(30deg)}</style><script src="app.js"></script><link href="https://cdn.example/normalize.css">'
    const output = repairModernCssControls(input)
    expect(output).not.toContain('href="reset.css"')
    expect(output).not.toContain('src="prefixfree.min.js"')
    expect(output).not.toContain('@import')
    expect(output).toContain('.card{transform:rotate(30deg)}')
    expect(output).toContain('src="app.js"')
    expect(output).toContain('https://cdn.example/normalize.css')
  })

  it('예상하는 보조 참조가 없는 원본에는 적용하지 않는다', () => {
    expect(() => repairModernCssControls('<script src="app.js"></script>')).toThrow(
      'OPTIONAL_CSS_BASELINE_SOURCE_CHANGED',
    )
  })
})
