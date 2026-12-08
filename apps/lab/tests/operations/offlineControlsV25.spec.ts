// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { repairOfflineControlsV25Html } from '../../scripts/offline-controls-v25.mjs'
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
describe('source-bound GSAP callback adaptation v25', () => {
  it('changes exact legacy API call while retaining original shape and controller', () => {
    const r = repairOfflineControlsV25Html(html, repair, prefix)
    expect(r.html).toContain('id="original-shape"')
    expect(r.html).toContain('function original(){timeline.call(callback,[],"+=0")}')
    expect(r.html).not.toContain('addCallback')
  })
  it('rejects changed original code and invalid replacement counts', () => {
    expect(() =>
      repairOfflineControlsV25Html(
        html.replace('function original', 'function changed'),
        repair,
        prefix,
      ),
    ).toThrow('OFFLINE_V25_CONTROLLER_CHANGED')
    expect(() =>
      repairOfflineControlsV25Html(
        html,
        {
          ...repair,
          exactControllerRepairs: [{ ...repair.exactControllerRepairs[0], expectedMatches: 2 }],
        },
        prefix,
      ),
    ).toThrow('OFFLINE_V25_REPAIR_SOURCE_CHANGED')
  })
})
