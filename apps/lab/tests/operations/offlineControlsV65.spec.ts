// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import {
  repairOfflineControlsV65Html,
  validateRemovedOriginalAssetsV65,
} from '../../scripts/offline-controls-v65.mjs'
const hash = (s: string) => createHash('sha256').update(s).digest('hex'),
  code = 'function original(){return true}',
  prefix = '/runtime/fixture/version',
  html =
    '<html><head></head><body class="fixture"><svg id="source-shape"></svg><script src="' +
    prefix +
    '/__codepen_assets__/legacy.js"></script><script>' +
    code +
    '</script></body></html>',
  repair = {
    sourceGuard: 'fixture',
    originalControllerSha256: hash(code),
    exactControllerRepairs: [],
    exactMarkupRepairs: [
      {
        before: '<script src="{RUNTIME_PREFIX}/__codepen_assets__/legacy.js"></script>',
        after: '',
        expectedMatches: 1,
      },
    ],
  }
describe('source-bound whole dependency removal and explicit runtime-prefix repair v65', () => {
  it('retains source shape and original controller while removing exact local script tag', () => {
    const r = repairOfflineControlsV65Html(html, repair, prefix)
    expect(r.html).toContain('id="source-shape"')
    expect(r.html).toContain(code)
    expect(r.html).not.toContain('legacy.js')
  })
  it('rejects changed or duplicate markup and controller drift', () => {
    expect(() =>
      repairOfflineControlsV65Html(html.replace('legacy.js', 'changed.js'), repair, prefix),
    ).toThrow('OFFLINE_V65_MARKUP_CHANGED')
    expect(() =>
      repairOfflineControlsV65Html(html.replace(code, 'function changed(){}'), repair, prefix),
    ).toThrow('OFFLINE_V65_CONTROLLER_CHANGED')
  })
  it('validates exact file path and SHA before a whole cached dependency can be excluded', () => {
    const item = { path: '/__codepen_assets__/legacy.js', sha256: 'a'.repeat(64) },
      base = { hashes: [item] }
    expect(validateRemovedOriginalAssetsV65(base, [item])).toEqual([item])
    expect(() =>
      validateRemovedOriginalAssetsV65(base, [{ ...item, sha256: 'b'.repeat(64) }]),
    ).toThrow('OFFLINE_V65_REMOVAL_SOURCE_CHANGED')
    expect(() => validateRemovedOriginalAssetsV65(base, [item, item])).toThrow(
      'OFFLINE_V65_REMOVAL_BINDING_INVALID',
    )
  })
  it('rejects entry/license deletion, traversal, external paths and malformed hashes', () => {
    for (const path of [
      '/index.html',
      '/LICENSE.txt',
      '/__codepen_assets__/../legacy.js',
      'https://example.com/legacy.js',
    ])
      expect(() =>
        validateRemovedOriginalAssetsV65({ hashes: [] }, [{ path, sha256: 'a'.repeat(64) }]),
      ).toThrow('OFFLINE_V65_REMOVAL_BINDING_INVALID')
    expect(() =>
      validateRemovedOriginalAssetsV65({ hashes: [] }, [
        { path: '/__codepen_assets__/legacy.js', sha256: 'bad' },
      ]),
    ).toThrow('OFFLINE_V65_REMOVAL_BINDING_INVALID')
  })
})
