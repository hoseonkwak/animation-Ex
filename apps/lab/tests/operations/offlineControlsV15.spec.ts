// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { existingVisualSampleImage } from '../../scripts/repair-existing-visuals-frozen-v1.mjs'
import { repairOfflineControlsV15Html } from '../../scripts/offline-controls-v15.mjs'
const hash = (b: Uint8Array) => createHash('sha256').update(b).digest('hex')
const sourceUrl = 'https://example.test/photo.jpg',
  sample = existingVisualSampleImage(sourceUrl, 'landscape'),
  image = { sourceUrl, role: 'landscape', sha256: hash(sample.bytes), expectedMatches: 1 }
const html =
  '<html><head></head><body class="fixture"><img src="' +
  sourceUrl +
  '"><script>originalHoverController()</script></body></html>'
describe('source-bound independent image repair v15', () => {
  it('preserves original interaction while replacing explicitly bound image with own SVG', () => {
    const r = repairOfflineControlsV15Html(
      html,
      { sourceGuard: 'fixture', sampleVisualImages: [image] },
      '/runtime/test/v',
    )
    expect(r.html).toContain('data:image/svg+xml,')
    expect(r.html).not.toContain(sourceUrl)
    expect(r.html).toContain('originalHoverController()')
    expect(r.observations.independentlyAuthoredImages[0].sha256).toBe(image.sha256)
  })
  it('rejects changed image SHA and occurrence count', () => {
    expect(() =>
      repairOfflineControlsV15Html(
        html,
        { sourceGuard: 'fixture', sampleVisualImages: [{ ...image, sha256: 'changed' }] },
        '/runtime/test/v',
      ),
    ).toThrow('OFFLINE_V15_SAMPLE_IMAGE_CHANGED')
    expect(() =>
      repairOfflineControlsV15Html(
        html + html,
        { sourceGuard: 'fixture', sampleVisualImages: [image] },
        '/runtime/test/v',
      ),
    ).toThrow('OFFLINE_V15_IMAGE_BINDING_CHANGED')
  })
  it('authored samples are deterministic but distinct across original references', () => {
    expect(hash(existingVisualSampleImage(sourceUrl, 'landscape').bytes)).toBe(image.sha256)
    expect(hash(existingVisualSampleImage(sourceUrl + '2', 'landscape').bytes)).not.toBe(
      image.sha256,
    )
  })
})
