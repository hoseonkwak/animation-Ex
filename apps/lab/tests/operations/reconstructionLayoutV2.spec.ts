// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { injectReconstructionLayoutV2 } from '../../scripts/reconstruction-layout-v2.mjs'

describe('재구성 배치 예외의 body 좌표 수선', () => {
  it('원본 본문과 코드를 보존하고 가림이나 실행 권한 확장을 추가하지 않는다', () => {
    const body =
      '<body><main><button>원본 제어</button><canvas></canvas></main><script>window.original=true</script></body>'
    const source =
      '<html><head><style>main>:last-child{color:blue}</style></head>' + body + '</html>'
    const output = injectReconstructionLayoutV2(source, {
      strategy: 'fit-body-canvas-v2',
      designWidth: 600,
    })
    expect(output.slice(output.indexOf('<body>'))).toBe(body + '</html>')
    expect(output).toContain('<style>main>:last-child{color:blue}</style>')
    expect(output).toContain('data-motion-layout="fit-body-canvas-v2"')
    expect(output).toContain('{"designWidth":600}')
    expect(output).not.toMatch(/setProperty\(['"]overflow/)
    expect(output).not.toContain('allow-same-origin')
    expect(output).not.toContain('unsafe-eval')
  })
  it('원인별 소스 수선은 알려진 한 지점만 바꾸고 원본이 다르면 중단한다', () => {
    const plane = injectReconstructionLayoutV2(
      '<html><head><style>.text h1 {color:red}</style></head><body><h1>Original</h1></body></html>',
      { sourcePatch: 'text-plane-intrinsic-width-v1' },
    )
    expect(plane).toContain('display: inline-block; width: max-content; max-width: none;')
    expect(plane).toContain('<h1>Original</h1>')
    const originalWall = 'Body.setPosition(walls[1], { x: document.body.clientWidth + 50, y: 0 });'
    const physics = injectReconstructionLayoutV2(
      '<html><head><style>.anarchy {position:absolute}</style></head><body><script>' +
        originalWall +
        '</script></body></html>',
      { sourcePatch: 'matter-dom-viewport-v1' },
    )
    expect(physics).toContain('left: 0; top: 0;')
    expect(physics).toContain('Body.setPosition(walls[1], { x: window.innerWidth + 50, y: 0 });')
    const focus = injectReconstructionLayoutV2(
      '<html><head></head><body><input autofocus="" placeholder="Username" type="text"></body></html>',
      { sourcePatch: 'opaque-manual-focus-v1' },
    )
    expect(focus).toContain('<input placeholder="Username" type="text">')
    expect(focus).not.toContain('autofocus=')
    expect(() =>
      injectReconstructionLayoutV2('<html></html>', {
        sourcePatch: 'text-plane-intrinsic-width-v1',
      }),
    ).toThrow('LAYOUT_SOURCE_PATCH_MISMATCH')
    expect(() =>
      injectReconstructionLayoutV2('<html></html>', { sourcePatch: 'ignore-errors' }),
    ).toThrow('UNSUPPORTED_LAYOUT_SOURCE_PATCH')
  })
  it('지원하지 않는 전략과 문서에 주입할 수 없는 폭 설정은 거절한다', () => {
    expect(() =>
      injectReconstructionLayoutV2('<html></html>', { strategy: 'clip-artwork' }),
    ).toThrow('UNSUPPORTED_RECONSTRUCTION_LAYOUT_V2')
    for (const designWidth of [0, -1, Infinity, 9000, '600', '</script>'])
      expect(() => injectReconstructionLayoutV2('<html></html>', { designWidth })).toThrow(
        'INVALID_RECONSTRUCTION_DESIGN_WIDTH',
      )
    for (const designWidthRatio of [0, Infinity, 5, '1.3'])
      expect(() => injectReconstructionLayoutV2('<html></html>', { designWidthRatio })).toThrow(
        'INVALID_RECONSTRUCTION_DESIGN_RATIO',
      )
    expect(() => injectReconstructionLayoutV2('<html></html>', null)).toThrow(
      'INVALID_RECONSTRUCTION_LAYOUT_CONFIG',
    )
  })
})
