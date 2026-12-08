// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { repairOfflineControlsV18Html } from '../../scripts/offline-controls-v18.mjs'
const hash = (s: string) => createHash('sha256').update(s).digest('hex'),
  prefix = '/runtime/fixture/version'
describe('source-bound native control repair v18', () => {
  it('removes exactly bound legacy controller and external script while retaining SVG markup', () => {
    const code = 'legacySpectrumController()'
    const html =
      '<html><head></head><body class="fixture"><svg id="pattern"></svg><script src="https://example.test/library.js"></script><script>' +
      code +
      '</script></body></html>'
    const plan = {
      sourceGuard: 'fixture',
      nativePatternControls: true,
      originalControllerSha256: hash(code),
      removedExternalScripts: [{ url: 'https://example.test/library.js', expectedMatches: 1 }],
    }
    const result = repairOfflineControlsV18Html(html, plan, prefix)
    expect(result.html).not.toContain('legacySpectrumController()')
    expect(result.html).not.toContain('example.test')
    expect(result.html).toContain('<svg id="pattern">')
    expect(result.html).toContain("CSS.supports('color', el.value)")
    expect(() =>
      repairOfflineControlsV18Html(html.replace(code, 'changed()'), plan, prefix),
    ).toThrow('OFFLINE_V18_CONTROLLER_CHANGED')
  })
  it('rejects unexpected external-script shape', () => {
    expect(() =>
      repairOfflineControlsV18Html(
        '<body class="fixture"></body>',
        {
          sourceGuard: 'fixture',
          removedExternalScripts: [{ url: 'https://example.test/library.js', expectedMatches: 1 }],
        },
        prefix,
      ),
    ).toThrow('OFFLINE_V18_EXTERNAL_SCRIPT_CHANGED')
  })
  it('fixes only known duplicate active-slide source and rejects unrelated markup', () => {
    const html =
      '<html><head></head><body class="fixture"><div class="slide active">one</div><div class="slide active">two</div></body></html>'
    const r = repairOfflineControlsV18Html(
      html,
      { sourceGuard: 'fixture', correctDuplicateActiveSlide: true },
      prefix,
    )
    expect(r.html.match(/class="slide active"/g)).toHaveLength(1)
    expect(r.html).toContain('<div class="slide">two</div>')
    expect(() =>
      repairOfflineControlsV18Html(
        html.replace('class="slide active">two', 'class="slide">two'),
        { sourceGuard: 'fixture', correctDuplicateActiveSlide: true },
        prefix,
      ),
    ).toThrow('OFFLINE_V18_DUPLICATE_ACTIVE_CHANGED')
  })
})
