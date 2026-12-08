// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { repairOfflineControlsV45Html } from '../../scripts/offline-controls-v45.mjs'
const prefix = '/runtime/fixture/version',
  html =
    '<html><head><style>.left-side.active{opacity:1}</style></head><body><main x-data="{leftSide:false}"><svg id="kept-shape"></svg></main><script src="https://cdn.example/alpine.js"></script></body></html>',
  repair = {
    sourceGuard: '.left-side.active',
    exactMarkupRepairs: [{ before: 'x-data="{leftSide:false}"', after: '', expectedMatches: 1 }],
  }
describe('source bound social panels native state port v45', () => {
  it('retains source layout and artwork while removing only bound directive and unavailable dependency', () => {
    const r = repairOfflineControlsV45Html(html, repair, prefix)
    expect(r.html).toContain('id="kept-shape"')
    expect(r.html).toContain('.left-side.active{opacity:1}')
    expect(r.html).not.toContain('x-data=')
    expect(r.html).not.toContain('https://cdn.example')
    expect(r.observations.nativeAlpineStatePort).toEqual(['leftSide', 'rightSide'])
  })
  it('rejects drift or ambiguous duplicate directives', () => {
    expect(() =>
      repairOfflineControlsV45Html(html.replace('leftSide:false', 'leftSide:true'), repair, prefix),
    ).toThrow('OFFLINE_V45_MARKUP_CHANGED')
    expect(() =>
      repairOfflineControlsV45Html(
        html.replace('<main ', '<main x-data="{leftSide:false}" '),
        repair,
        prefix,
      ),
    ).toThrow('OFFLINE_V45_MARKUP_CHANGED')
  })
  it('ships fixed native events without evaluating original Alpine expressions', () => {
    const r = repairOfflineControlsV45Html(html, repair, prefix)
    expect(r.html).toContain("e.key === 'Escape'")
    expect(r.html).toContain('aria-expanded')
    expect(r.html).not.toMatch(/new Function|eval\s*\(/)
    expect(r.observations.noEval).toBe(true)
  })
})
