// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { repairOfflineControlsV55Html } from '../../scripts/offline-controls-v55.mjs'
const hash = (s: string) => createHash('sha256').update(s).digest('hex'),
  prefix = '/runtime/fixture/version',
  code = 'function original(){timeline.addCallback(callback,"+=0")}'
const html =
  '<html><head><base href="/runtime/fixture/version/"></head><body class="fixture"><svg><path id="original-shape"></path></svg><script>' +
  code +
  '</script></body></html>'
const repair = {
  sourceGuard: 'fixture',
  localDocumentFragments: true,
  originalControllerSha256: hash(code),
  exactControllerRepairs: [
    { before: 'addCallback(callback,"+=0")', after: 'call(callback,[],"+=0")', expectedMatches: 1 },
  ],
}
describe('source-bound UI controller and media markup adaptation v55', () => {
  it('changes exact legacy API call while retaining original shape and controller', () => {
    const r = repairOfflineControlsV55Html(html, repair, prefix)
    expect(r.html).toContain('id="original-shape"')
    expect(r.html).toContain('function original(){timeline.call(callback,[],"+=0")}')
    expect(r.html).not.toContain('addCallback')
  })
  it('rejects changed original code and invalid replacement counts', () => {
    expect(() =>
      repairOfflineControlsV55Html(
        html.replace('function original', 'function changed'),
        repair,
        prefix,
      ),
    ).toThrow('OFFLINE_V55_CONTROLLER_CHANGED')
    expect(() =>
      repairOfflineControlsV55Html(
        html,
        {
          ...repair,
          exactControllerRepairs: [{ ...repair.exactControllerRepairs[0], expectedMatches: 2 }],
        },
        prefix,
      ),
    ).toThrow('OFFLINE_V55_REPAIR_SOURCE_CHANGED')
  })
  it('replaces only the exact source video and rejects changed or duplicate markup', () => {
    const before = '<video><source src="https://example.com/bg.mp4"></video>',
      after = '<div class="local-gradient-background"></div>',
      mediaHtml = html.replace('<svg>', before + '<svg>'),
      bound = { ...repair, exactMarkupRepairs: [{ before, after, expectedMatches: 1 }] }
    const r = repairOfflineControlsV55Html(mediaHtml, bound, prefix)
    expect(r.html).toContain(after)
    expect(r.html).not.toContain('<video>')
    expect(r.html).toContain('id="original-shape"')
    expect(() =>
      repairOfflineControlsV55Html(mediaHtml.replace('.mp4', '.webm'), bound, prefix),
    ).toThrow('OFFLINE_V55_MARKUP_CHANGED')
    expect(() =>
      repairOfflineControlsV55Html(mediaHtml.replace(before, before + before), bound, prefix),
    ).toThrow('OFFLINE_V55_MARKUP_CHANGED')
  })
  it('removes only the exact own runtime base for local SVG use and rejects a foreign base', () => {
    const local = html,
      r = repairOfflineControlsV55Html(local, repair, prefix)
    expect(r.html).not.toContain('<base')
    expect(r.html).toContain('id="original-shape"')
    expect(() =>
      repairOfflineControlsV55Html(
        html.replace(prefix + '/', 'https://example.com/'),
        repair,
        prefix,
      ),
    ).toThrow('OFFLINE_V32_LOCAL_BASE_CHANGED')
  })
})
