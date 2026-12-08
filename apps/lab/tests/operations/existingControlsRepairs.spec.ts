// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairExistingControlsSource } from '../../scripts/existing-controls-repairs.mjs'

describe('기존 controls의 외부 폰트와 네이티브 심볼 수선', () => {
  const strategy = 'system-fonts-and-native-symbols-v1'
  it('외부 폰트·아이콘 공급자만 제거하고 원본 앱과 일반 스타일 의존성을 보존한다', () => {
    const source = `<html><head><link href="https://fonts.googleapis.com/css?family=Example" rel="stylesheet"><link href="https://example.test/app.css" rel="stylesheet"><style>@font-face{font-family:example;src:url(example.woff2)}.card{transform:rotate(12deg)}@keyframes card{to{opacity:0}}</style></head><body><i class="fa fa-search"></i><script src="https://kit.fontawesome.com/example.js"></script><script src="https://cdn.example.test/react.js"></script><script>startOriginalApplication()</script></body></html>`
    const output = repairExistingControlsSource(source, strategy)
    expect(output).not.toContain('fonts.googleapis.com')
    expect(output).not.toContain('kit.fontawesome.com')
    expect(output).not.toContain('@font-face')
    expect(output).toContain('https://example.test/app.css')
    expect(output).toContain('https://cdn.example.test/react.js')
    expect(output).toContain('startOriginalApplication()')
    expect(output).toContain('.card{transform:rotate(12deg)}')
    expect(output).toContain('@keyframes card{to{opacity:0}}')
    expect(output).toContain('--native-symbol:"⌕"')
  })
  it('실제 FontAwesome JS API를 사용하는 앱은 제거해 성공으로 바꾸지 않는다', () => {
    expect(() =>
      repairExistingControlsSource(
        '<head></head><script>FontAwesome.dom.watch()</script>',
        strategy,
      ),
    ).toThrow('FONT_AWESOME_JS_API_IS_REFERENCED')
  })
  it('v2는 잘못 삽입한 타입 선언 script만 제거하고 React 런타임은 남긴다', () => {
    const input =
      '<head></head><script src="https://unpkg.com/@types/react@17.0.44/index.d.ts"></script><script src="https://unpkg.com/react@17/umd/react.development.js"></script><script>ReactDOM.render(App)</script>'
    const output = repairExistingControlsSource(
      input,
      'system-fonts-native-symbols-and-type-imports-v2',
    )
    expect(output).not.toContain('@types/react')
    expect(output).toContain('react@17/umd/react.development.js')
    expect(output).toContain('ReactDOM.render(App)')
  })
  it('v2는 폰트 kit만 삽입하는 보조 스크립트만 대체하고 앱 코드가 섞이면 보존한다', () => {
    const fontOnly =
      'const script = document.createElement("script"); script.src = "https://kit.fontawesome.com/fixture.js"; document.body.appendChild(script);'
    expect(
      repairExistingControlsSource(
        fontOnly,
        'system-fonts-native-symbols-and-type-imports-v2',
        '/dependency.js',
      ),
    ).toContain('External font kit replaced')
    expect(
      repairExistingControlsSource(
        fontOnly + ' startApplication();',
        'system-fonts-native-symbols-and-type-imports-v2',
        '/dependency.js',
      ),
    ).toContain('startApplication()')
    expect(repairExistingControlsSource(fontOnly, strategy, '/dependency.js')).toBe(fontOnly)
  })
  it('CSS import 중 폰트 이외의 스타일과 JavaScript 파일은 유지한다', () => {
    const css =
      '@import url("https://weloveiconfonts.com/api/?family=fontawesome");@import url("layout.css");button{color:red}'
    expect(repairExistingControlsSource(css, strategy, '/main.css')).toBe(
      '@import url("layout.css");button{color:red}',
    )
    expect(repairExistingControlsSource('window.ready=true', strategy, '/main.js')).toBe(
      'window.ready=true',
    )
    expect(() => repairExistingControlsSource('source', 'unknown')).toThrow(
      'UNKNOWN_EXISTING_CONTROLS_REPAIR',
    )
  })
})
