// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { repairOfflineControlsV46Html } from '../../scripts/offline-controls-v46.mjs'
const hash = (s: string) => createHash('sha256').update(s).digest('hex'),
  prefix = '/runtime/fixture/version',
  code = 'function original(){timeline.addCallback(callback,"+=0")}'
const html =
  '<html><head></head><body class="fixture"><svg><path id="original-shape"></path></svg><script>' +
  code +
  '</script></body></html>'
const repair = {
  sourceGuard: 'fixture',
  originalControllerSha256: hash(code),
  exactControllerRepairs: [
    { before: 'addCallback(callback,"+=0")', after: 'call(callback,[],"+=0")', expectedMatches: 1 },
  ],
}
describe('source-bound UI controller and media markup adaptation v46', () => {
  it('changes exact legacy API call while retaining original shape and controller', () => {
    const r = repairOfflineControlsV46Html(html, repair, prefix)
    expect(r.html).toContain('id="original-shape"')
    expect(r.html).toContain('function original(){timeline.call(callback,[],"+=0")}')
    expect(r.html).not.toContain('addCallback')
  })
  it('rejects changed original code and invalid replacement counts', () => {
    expect(() =>
      repairOfflineControlsV46Html(
        html.replace('function original', 'function changed'),
        repair,
        prefix,
      ),
    ).toThrow('OFFLINE_V46_CONTROLLER_CHANGED')
    expect(() =>
      repairOfflineControlsV46Html(
        html,
        {
          ...repair,
          exactControllerRepairs: [{ ...repair.exactControllerRepairs[0], expectedMatches: 2 }],
        },
        prefix,
      ),
    ).toThrow('OFFLINE_V46_REPAIR_SOURCE_CHANGED')
  })
  it('replaces only the exact source video and rejects changed or duplicate markup', () => {
    const before = '<video><source src="https://example.com/bg.mp4"></video>',
      after = '<div class="local-gradient-background"></div>',
      mediaHtml = html.replace('<svg>', before + '<svg>'),
      bound = { ...repair, exactMarkupRepairs: [{ before, after, expectedMatches: 1 }] }
    const r = repairOfflineControlsV46Html(mediaHtml, bound, prefix)
    expect(r.html).toContain(after)
    expect(r.html).not.toContain('<video>')
    expect(r.html).toContain('id="original-shape"')
    expect(() =>
      repairOfflineControlsV46Html(mediaHtml.replace('.mp4', '.webm'), bound, prefix),
    ).toThrow('OFFLINE_V46_MARKUP_CHANGED')
    expect(() =>
      repairOfflineControlsV46Html(mediaHtml.replace(before, before + before), bound, prefix),
    ).toThrow('OFFLINE_V46_MARKUP_CHANGED')
  })
})
