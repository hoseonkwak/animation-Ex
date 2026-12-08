// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { repairOfflineControlsV35Css } from '../../scripts/offline-controls-v35.mjs'
const hash = (s: string) => createHash('sha256').update(s).digest('hex'),
  font = '@import url(https://fonts.example/style.css);',
  source = font + '\n.gallery{animation-timeline:view();scroll-snap-type:y mandatory}',
  binding = { sha256: hash(source), removeImports: [{ text: font, expectedMatches: 1 }] }
describe('source-bound original scroll gallery CSS v35', () => {
  it('removes only pinned font import and preserves native animation/snap declarations', () => {
    const output = repairOfflineControlsV35Css(source, binding)
    expect(output).not.toContain('fonts.example')
    expect(output).toContain('.gallery{animation-timeline:view();scroll-snap-type:y mandatory}')
  })
  it('rejects changed CSS bytes and unexpected import counts', () => {
    expect(() => repairOfflineControlsV35Css(source + ' ', binding)).toThrow(
      'OFFLINE_V35_CSS_SOURCE_CHANGED',
    )
    expect(() =>
      repairOfflineControlsV35Css(source, {
        ...binding,
        removeImports: [{ text: font, expectedMatches: 2 }],
      }),
    ).toThrow('OFFLINE_V35_CSS_IMPORT_CHANGED')
  })
})
