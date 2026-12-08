// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { repairOfflineControlsV34Html } from '../../scripts/offline-controls-v34.mjs'
const prefix = '/runtime/fixture/version',
  html =
    '<html><head></head><body class="fixture"><div class="card"><h2 class="name">Original</h2><svg><path id="hex"/></svg></div></body></html>'
describe('source-static related card editing v34', () => {
  it('retains original card and adds only related name/color editing with safely serialized config', () => {
    const r = repairOfflineControlsV34Html(
      html,
      {
        sourceGuard: 'fixture',
        staticPractice: {
          cardSelector: '.card',
          textSelector: '.name</script><script>bad()</script>',
          colorProperty: '--color',
        },
      },
      prefix,
    )
    expect(r.html).toContain('<h2 class="name">Original</h2>')
    expect(r.html).toContain('id="hex"')
    expect(r.html).not.toContain('.name</script><script>bad()')
    expect(r.html).toContain('정적 카드 디자인')
    expect(r.html).toContain('name.textContent = text.value')
  })
  it('rejects unrelated CSS property targets', () => {
    expect(() =>
      repairOfflineControlsV34Html(
        html,
        {
          sourceGuard: 'fixture',
          staticPractice: {
            cardSelector: '.card',
            textSelector: '.name',
            colorProperty: 'background-image',
          },
        },
        prefix,
      ),
    ).toThrow('OFFLINE_V34_STATIC_PRACTICE_CONFIG')
  })
})
