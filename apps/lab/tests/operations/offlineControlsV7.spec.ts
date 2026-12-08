// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairOfflineControlsV7Html } from '../../scripts/offline-controls-v7.mjs'
const prefix = '/runtime/fixture/version'
describe('기존 카드/입력의 offline v7', () => {
  it('원본 인라인 배경 주소를 자체 샘플로 전환하면서 호버 CSS를 보존한다', () => {
    const html =
      '<html><head><style>.card:hover{height:250px}</style></head><body class="fixture"><div class="card" style="background-image:url(\'https://old.example/poster.jpg\')"></div></body></html>'
    const result = repairOfflineControlsV7Html(
      html,
      { sourceGuard: 'fixture', sampleInlineImages: true },
      prefix,
    )
    expect(result.html).not.toContain('old.example')
    expect(result.html).toContain('data:image/svg+xml,')
    expect(result.html).toContain('.card:hover{height:250px}')
    expect(result.observations.sampleInlineImages).toBe(1)
  })
  it('글자 개수 계산의 명시된 오타만 고치고 글자 점프 제어는 보존한다', () => {
    const html =
      '<html><head></head><body class="fixture"><script>const count=letters.filter(character => character => !/\\s/.test(character)).length; animateLetters(count);</script></body></html>'
    const output = repairOfflineControlsV7Html(
      html,
      { sourceGuard: 'fixture', correctCharacterFilter: true },
      prefix,
    )
    expect(output.html).toContain('filter(character => !/\\s/.test(character))')
    expect(output.html).toContain('animateLetters(count)')
    expect(() =>
      repairOfflineControlsV7Html(
        html.replace('character => character =>', 'unexpected =>'),
        { sourceGuard: 'fixture', correctCharacterFilter: true },
        prefix,
      ),
    ).toThrow('OFFLINE_V7_CHARACTER_FILTER_CHANGED')
  })
})
