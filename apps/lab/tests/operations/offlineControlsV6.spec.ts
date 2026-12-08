// @vitest-environment node
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { repairOfflineControlsV6Html } from '../../scripts/offline-controls-v6.mjs'
const prefix = '/runtime/fixture/version',
  hash = (s: string) => createHash('sha256').update(s).digest('hex')
describe('원본 메뉴 컨트롤러를 보존하는 offline v6', () => {
  it('동일 인라인 스크립트의 본체는 유지하고 검증한 추천 호출만 AST로 제외한다', () => {
    const call = 'alsolike("old","recommendation");',
      html =
        '<html><head></head><body class="fixture"><script>document.addEventListener("click",originalMenuController);' +
        call +
        '</script></body></html>'
    const output = repairOfflineControlsV6Html(
      html,
      { sourceGuard: 'fixture', removeAncillaryCallHashes: [hash(call)] },
      prefix,
    )
    expect(output.html).toContain('document.addEventListener("click",originalMenuController)')
    expect(output.html).not.toContain(call)
    expect(output.observations.removedAncillaryCalls).toEqual([hash(call)])
  })
  it('추천 호출 내용이 바뀌거나 사라지면 조용히 버리지 않고 거부한다', () => {
    const html =
      '<html><head></head><body class="fixture"><script>alsolike("changed");</script></body></html>'
    expect(() =>
      repairOfflineControlsV6Html(
        html,
        { sourceGuard: 'fixture', removeAncillaryCallHashes: [hash('expected')] },
        prefix,
      ),
    ).toThrow('OFFLINE_V6_ANCILLARY_CALL_CHANGED')
    expect(() =>
      repairOfflineControlsV6Html(
        html.replace('alsolike("changed");', ''),
        { sourceGuard: 'fixture', removeAncillaryCallHashes: [hash('expected')] },
        prefix,
      ),
    ).toThrow('OFFLINE_V6_ANCILLARY_CALL_MISSING')
  })
  it('외부 아이콘 SVG는 자체 선 그림으로 대체하되 원본 CSS 변환과 활성 핸들러는 유지한다', () => {
    const html =
      '<html><head><style>.home{background:url(https://bennettfeely.com/cdpn/home.svg);transform:rotate(40deg)}</style></head><body class="fixture"><ion-icon name="home-outline"></ion-icon><script>document.addEventListener("click",activeLink)</script></body></html>'
    const result = repairOfflineControlsV6Html(
      html,
      { sourceGuard: 'fixture', sampleRadialIcons: true, nativeIonSymbols: true },
      prefix,
    )
    expect(result.html).not.toContain('bennettfeely.com/cdpn/home.svg')
    expect(result.html).toContain('data:image/svg+xml,')
    expect(result.html).toContain('transform:rotate(40deg)')
    expect(result.html).toContain('local-menu-symbol')
    expect(result.html).toContain('document.addEventListener("click",activeLink)')
  })
})
