// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { repairOfflineControlsV37Html } from '../../scripts/offline-controls-v37.mjs'
const hash = (s: string) => createHash('sha256').update(s).digest('hex'),
  prefix = '/runtime/fixture/version',
  path = '/__codepen_assets__/verified.css',
  source = '.site-header{position:fixed;z-index:10000}',
  binding = { path, sha256: hash(source), removeImports: [], expectedLinkMatches: 1 },
  html =
    '<html><head><link rel="stylesheet" href="' +
    prefix +
    path +
    '"></head><body class="fixture">Gallery</body></html>',
  repair = { sourceGuard: 'fixture', cssRepairs: [binding] }
describe('sourcebound inlining of acquired gallery style v37', () => {
  it('inlines exactly SHA-verified CSS in original link position without trusting cache paths globally', () => {
    const r = repairOfflineControlsV37Html(html, repair, prefix, [], [{ path, source }])
    expect(r.html).toContain(source)
    expect(r.html).toContain('data-preserved-source-css')
    expect(r.html).not.toContain('href="' + prefix + path + '"')
    expect(r.observations.sourceStylesInlined[0].inputSha256).toBe(binding.sha256)
  })
  it('rejects altered bytes, missing source, and missing link', () => {
    expect(() =>
      repairOfflineControlsV37Html(html, repair, prefix, [], [{ path, source: source + ' ' }]),
    ).toThrow('OFFLINE_V35_CSS_SOURCE_CHANGED')
    expect(() => repairOfflineControlsV37Html(html, repair, prefix)).toThrow(
      'OFFLINE_V37_STYLE_INPUT_MISSING',
    )
    expect(() =>
      repairOfflineControlsV37Html(
        html.replace('<link', '<meta'),
        repair,
        prefix,
        [],
        [{ path, source }],
      ),
    ).toThrow('OFFLINE_V37_STYLE_LINK_CHANGED')
  })
  it('escapes CSS string closing-style sequences without introducing executable HTML', () => {
    const css = '.x:before{content:"</style><script>bad()</script>"}',
      r = repairOfflineControlsV37Html(
        html,
        { sourceGuard: 'fixture', cssRepairs: [{ ...binding, sha256: hash(css) }] },
        prefix,
        [],
        [{ path, source: css }],
      )
    expect(r.html).not.toContain('</style><script>bad()')
  })
})
