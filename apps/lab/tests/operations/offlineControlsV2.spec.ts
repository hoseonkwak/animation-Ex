// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  offlineControlImage,
  repairOfflineControlsHtml,
} from '../../scripts/offline-controls-v2.mjs'

describe('문제가 확인된 controls의 외부 실행 의존 제거', () => {
  it('원본 입력 코드를 유지하며 jQuery는 로컬 MIT 파일로 지정하고 폰트·보조 스크립트를 제외한다', () => {
    const input =
      '<html lang="en"><head><link rel="canonical" href="https://codepen.io/reference"><link rel="stylesheet" href="https://font.example/icons.css"><style>@import url(https://font.example/font.css);.owl{background:url("https://dash.readme.io/img/owl-login.png")}</style></head><body><script src="https://cdn.example/jquery.min.js"></script><script src="https://cdn.example/prefixfree.js"></script><script>$("#password").on("focus",coverEyes);</script></body></html>'
    const output = repairOfflineControlsHtml(
      input,
      { sourceGuard: '#password' },
      '/runtime/example/version',
    )
    expect(output.html).toContain('/runtime/example/version/__offline_controls__/jquery.min.js')
    expect(output.html).toContain('$("#password").on("focus",coverEyes)')
    expect(output.html).toContain('rel="canonical" href="https://codepen.io/reference"')
    expect(output.html).not.toContain('@import')
    expect(output.html).not.toContain('src="https://')
    expect(output.html).toContain('data:image/svg+xml,')
    expect(output.observations.removedScripts).toContain('https://cdn.example/prefixfree.js')
  })

  it('Angular ng-style의 동적 표현식을 CSS URL로 오인해 바꾸지 않는다', () => {
    const input =
      "<html lang=\"en\"><head></head><body><div ng-style=\"{'background-image': 'url(' + card.bgImgUrl + ')'}\"></div><script>function initMap($card){google.maps.route();} const keep=1;</script></body></html>"
    const output = repairOfflineControlsHtml(
      input,
      { sourceGuard: 'function initMap($card)', localSampleMap: true },
      '/runtime/example/version',
    )
    expect(output.html).toContain("'url(' + card.bgImgUrl + ')'")
    expect(output.html).not.toContain('google.maps.route()')
    expect(output.html).toContain('샘플 경로 · 실제 지도 아님')
    expect(output.html).toContain('ng-csp="no-unsafe-eval"')
    expect(output.html).toContain('const keep=1')
  })

  it('3D 카드 버튼의 원본 핸들러를 보존하고 실제 포인터 타깃을 2D 표면으로 분리한다', () => {
    const input =
      '<html><head></head><body><button id="button" onclick="openCard()">Open Card</button><script>function openCard(){toggleCard()}</script></body></html>'
    const output = repairOfflineControlsHtml(
      input,
      { sourceGuard: 'function openCard()', pointerChristmas: true },
      '/runtime/example/version',
    )
    expect(output.html).toContain('onclick="openCard()"')
    expect(output.html).toContain('#button{transform:none;position:relative;z-index:10')
    expect(output.html).not.toContain('overflow:hidden')
    expect(() =>
      repairOfflineControlsHtml('unexpected', { sourceGuard: 'openCard' }, '/runtime/x'),
    ).toThrow('OFFLINE_CONTROL_SOURCE_CHANGED')
  })

  it('대체 그림은 네트워크 참조나 실행 코드를 포함하지 않는 직접 제작 SVG다', () => {
    for (const url of [
      'owl-login.png',
      'owl-login-arm.png',
      'wood-pattern.png',
      'avatar.jpg',
      'christmas-card.jpg',
      'landscape.jpg',
    ]) {
      const result = offlineControlImage(url)
      expect(result).toMatch(/^data:image\/svg\+xml,/)
      const svg = decodeURIComponent(result.split(',')[1])
      expect(svg).toContain('<svg')
      expect(svg).not.toMatch(/<script|onload=|<image|href=/)
    }
  })
})
