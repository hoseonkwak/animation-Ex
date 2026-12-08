// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairOfflineControlsV8Html } from '../../scripts/offline-controls-v8.mjs'
const prefix = '/runtime/fixture/version'
describe('공식 GSAP으로 이행하는 offline v8', () => {
  it('trial 스크립트 본체를 수선하지 않고 명시한 정식 runtime tag로 교체한다', () => {
    const html =
      '<html><head><script src="https://old.example/TweenMax.min.js"></script><script src="https://old.example/MorphSVG-trial.js"></script></head><body class="fixture"><script>gsap.to("#shape",{morphSVG:"#next"})</script></body></html>'
    const vendor = {
      version: '3.15.0',
      files: [{ filename: 'gsap.min.js' }, { filename: 'MorphSVGPlugin.min.js' }],
      managedScriptUrls: [
        'https://old.example/TweenMax.min.js',
        'https://old.example/MorphSVG-trial.js',
      ],
      managedAssetPaths: [],
    }
    const result = repairOfflineControlsV8Html(
      html,
      { sourceGuard: 'fixture', gsapVendor: vendor },
      prefix,
      ['/__gsap_vendor__/gsap.min.js', '/__gsap_vendor__/MorphSVGPlugin.min.js'],
    )
    expect(result.html).not.toContain('old.example')
    expect(result.html).toContain(prefix + '/__gsap_vendor__/MorphSVGPlugin.min.js')
    expect(result.html).toContain('gsap.to("#shape",{morphSVG:"#next"})')
    expect(result.observations.officialGsapVersion).toBe('3.15.0')
  })
  it('원본 Anticipate easing 두 곳만 명시적으로 대체하고 변경된 입력은 거부한다', () => {
    const html =
      '<html><head></head><body class="fixture"><script>const ease1=Anticipate.easeIn,ease2=Anticipate.easeIn; originalToggle()</script></body></html>'
    const result = repairOfflineControlsV8Html(
      html,
      { sourceGuard: 'fixture', anticipateToBackEase: true },
      prefix,
    )
    expect(result.html).toContain('ease1="back.in(1.7)"')
    expect(result.html).toContain('originalToggle()')
    expect(() =>
      repairOfflineControlsV8Html(
        html.replace('ease1=Anticipate.easeIn,', ''),
        { sourceGuard: 'fixture', anticipateToBackEase: true },
        prefix,
      ),
    ).toThrow('OFFLINE_V8_ANTICIPATE_CHANGED')
  })
  it('완료 체크를 직접 그린 intrinsic-size SVG로 대체하고 진행 컨트롤러를 유지한다', () => {
    const html =
      '<html><head></head><body class="fixture"><img src="https://old.example/check.svg"><script>startProgress()</script></body></html>'
    const result = repairOfflineControlsV8Html(
      html,
      { sourceGuard: 'fixture', sampleCheckmark: true },
      prefix,
    )
    expect(result.html).not.toContain('old.example')
    expect(result.html).toContain('width%3D%2248%22')
    expect(result.html).toContain('startProgress()')
  })
})
