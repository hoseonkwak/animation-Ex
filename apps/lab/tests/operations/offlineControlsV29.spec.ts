// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { repairOfflineControlsV29Html } from '../../scripts/offline-controls-v29.mjs'
const hash = (s: string) => createHash('sha256').update(s).digest('hex'),
  code = 'oldDatepicker()',
  prefix = '/runtime/fixture/version',
  html =
    '<html><head></head><body class="fixture"><input id="start-date"><input id="end-date"><script src="https://example.test/plugin.js"></script><script>' +
    code +
    '</script></body></html>',
  repair = {
    sourceGuard: 'fixture',
    originalControllerSha256: hash(code),
    removedExternalScripts: [{ url: 'https://example.test/plugin.js', expectedMatches: 1 }],
  }
describe('sourcebound native flight calendar v29', () => {
  it('preserves original date fields, replaces bound unavailable plugin, and emits local native widget', () => {
    const r = repairOfflineControlsV29Html(html, repair, prefix)
    expect(r.html).toContain('id="start-date"')
    expect(r.html).toContain('id="end-date"')
    expect(r.html).not.toContain('oldDatepicker()')
    expect(r.html).not.toContain('example.test')
    expect(r.html).toContain('nativeFlightCalendar')
    expect(r.html).toContain("popup.setAttribute('role', 'dialog')")
  })
  it('rejects changed source and missing pinned external script', () => {
    expect(() =>
      repairOfflineControlsV29Html(html.replace(code, 'changed()'), repair, prefix),
    ).toThrow('OFFLINE_V29_CONTROLLER_CHANGED')
    expect(() =>
      repairOfflineControlsV29Html(
        html.replace('https://example.test/plugin.js', 'https://example.test/changed.js'),
        repair,
        prefix,
      ),
    ).toThrow('OFFLINE_V29_EXTERNAL_SCRIPT_CHANGED')
  })
})
