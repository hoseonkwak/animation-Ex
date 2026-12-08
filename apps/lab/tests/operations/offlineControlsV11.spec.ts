// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairOfflineControlsV11Html } from '../../scripts/offline-controls-v11.mjs'
const prefix = '/runtime/fixture/version'
describe('opaque sandbox 내부 SVG fragment v11', () => {
  it('정확한 runtime 디렉터리 base만 제거하고 원본 use fragment와 SVG를 보존한다', () => {
    const html =
      '<html><head><base href="' +
      prefix +
      '/"></head><body class="fixture"><svg><symbol id="sample"><circle r="4"/></symbol><use xlink:href="#sample"/></svg></body></html>'
    const result = repairOfflineControlsV11Html(
      html,
      { sourceGuard: 'fixture', localSvgFragments: true },
      prefix,
    )
    expect(result.html).not.toContain('<base')
    expect(result.html).toContain('xlink:href="#sample"')
    expect(result.html).toContain('<circle r="4"/>')
    expect(result.observations.removedRuntimeDirectoryBase).toBe(true)
    expect(result.html).not.toContain('allow-same-origin')
  })
  it('다른 출처 base 또는 복수 base가 발견되면 조용히 제거하지 않는다', () => {
    for (const bases of [
      '<base href="https://elsewhere.example/">',
      '<base href="' + prefix + '/"><base href="' + prefix + '/">',
    ]) {
      const html = '<html><head>' + bases + '</head><body class="fixture"></body></html>'
      expect(() =>
        repairOfflineControlsV11Html(
          html,
          { sourceGuard: 'fixture', localSvgFragments: true },
          prefix,
        ),
      ).toThrow('OFFLINE_V11_LOCAL_BASE_CHANGED')
    }
  })
})
