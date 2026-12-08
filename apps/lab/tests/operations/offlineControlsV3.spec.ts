// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { repairOfflineControlsV3Html } from '../../scripts/offline-controls-v3.mjs'

describe('CSS와 native 입력을 보존하는 offline controls v3', () => {
  it('실제 소스에 포함된 로컬 CSS와 앱 스크립트만 보존한다', () => {
    const prefix = '/runtime/fixture/version'
    const html = `<html><head><link rel="stylesheet" href="${prefix}/style.css"><script src="${prefix}/main.js"></script><script src="https://track.example/footer.js"></script></head><body class="fixture"></body></html>`
    const output = repairOfflineControlsV3Html(html, { sourceGuard: 'fixture' }, prefix, [
      '/style.css',
      '/main.js',
    ])
    expect(output.html).toContain(`href="${prefix}/style.css"`)
    expect(output.html).toContain(`src="${prefix}/main.js"`)
    expect(output.html).not.toContain('https://track.example')
    expect(output.observations.protectedLocalResources).toBe(2)
  })

  it('폰트 weight 구분의 세미콜론을 CSS import의 끝으로 오인하지 않는다', () => {
    const html =
      '<html><head><style>@import url("https://fonts.example/css2?family=X:wght@100;300;700&display=swap");.fixture:hover{opacity:1}</style></head><body class="fixture"></body></html>'
    const output = repairOfflineControlsV3Html(
      html,
      { sourceGuard: 'fixture' },
      '/runtime/fixture/version',
    )
    expect(output.html).not.toContain('@import')
    expect(output.html).not.toContain('fonts.example')
    expect(output.html).toContain('.fixture:hover{opacity:1}')
    expect(output.html).toContain('a[href^="#"]')
    expect(output.html).toContain('target.scrollIntoView')
  })

  it('정확히 지정한 비핵심 font loader만 제거하고 인접 앱 코드를 보존한다', () => {
    const loader = 'loadFontsOnly();'
    const sha = createHash('sha256').update(loader).digest('hex')
    const html = `<html><head><script>${loader}</script></head><body class="fixture"><script>runActualApp();</script></body></html>`
    const output = repairOfflineControlsV3Html(
      html,
      { sourceGuard: 'fixture', removeInlineScriptHashes: [sha] },
      '/runtime/fixture/version',
    )
    expect(output.html).not.toContain(loader)
    expect(output.html).toContain('runActualApp();')
    expect(output.observations.removedInlineScripts).toEqual([sha])
    expect(() =>
      repairOfflineControlsV3Html(
        html,
        { sourceGuard: 'fixture', removeInlineScriptHashes: ['changed'] },
        '/runtime/fixture/version',
      ),
    ).toThrow('OFFLINE_INLINE_SCRIPT_TARGET_CHANGED')
  })

  it('장식 글꼴과 브랜드 도형은 명시된 예제에서만 자체 기호로 바꾼다', () => {
    const html =
      '<html><head></head><body class="fixture"><i class="material-icons">settings</i><svg viewBox="0 0 85 85"><path d="old"/></svg></body></html>'
    const output = repairOfflineControlsV3Html(
      html,
      { sourceGuard: 'fixture', materialIcons: true, sampleCubeFaces: true },
      '/runtime/fixture/version',
    )
    expect(output.html).toContain('aria-label="settings">⚙')
    expect(output.html).toContain('직접 그린 샘플 기호')
    expect(output.html).not.toContain('d="old"')
  })

  it('잘못 대체하면 직사각형이 되는 mask 이미지는 자체 2프레임 도형으로 재제작한다', () => {
    const html =
      '<html><head><style>.fixture{mask-image:url(https://s3-us-west-2.amazonaws.com/s.cdpn.io/79/mask-icons-cloud_2.svg);mask-composite:source-out}</style></head><body class="fixture"></body></html>'.replace(
        'mask-composite:source-out',
        'mask-composite: source-out',
      )
    const output = repairOfflineControlsV3Html(
      html,
      { sourceGuard: 'fixture', sampleMaskIcons: true },
      '/runtime/fixture/version',
    )
    expect(output.html).toContain('width%3D%22200%22%20height%3D%22100%22')
    expect(output.html).toContain('mask-composite: subtract')
    expect(output.html).not.toContain('mask-icons-cloud_2.svg')
    expect(output.observations.sampleMaskIcons).toBe(true)
  })
})
