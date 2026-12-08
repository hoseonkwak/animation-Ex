import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { describe, expect, it } from 'vitest'
import { repairInlineRasterImagesV94 } from '../../scripts/offline-controls-v94.mjs'
import { existingVisualSampleImage } from '../../scripts/repair-existing-visuals-frozen-v1.mjs'
const uri = 'data:image/jpg;base64,QUJD',
  sampleUrl = 'https://motion-lab.invalid/inline-raster-test',
  hash = (b: string | Uint8Array) => createHash('sha256').update(b).digest('hex'),
  binding = {
    sourceSha256: hash(uri),
    sourceBytes: Buffer.byteLength(uri),
    expectedMatches: 1,
    ownSampleSourceUrl: sampleUrl,
    ownSampleSha256: hash(existingVisualSampleImage(sampleUrl, 'landscape').bytes),
    role: 'landscape',
  }
describe('SHA-bound inline raster replacement', () => {
  it('replaces the exact opaque raster with ownSVG without copying it into observations', () => {
    const result = repairInlineRasterImagesV94('body{background:url(' + uri + ')}', [binding])
    expect(result.html).not.toContain(uri)
    expect(result.html).toContain('data:image/svg+xml,')
    expect(JSON.stringify(result.observations)).not.toContain('base64,')
    expect(result.observations[0].matches).toBe(1)
  })
  it('rejects changed source bytes rather than skipping', () => {
    expect(() => repairInlineRasterImagesV94('url(' + uri + 'RA)', [binding])).toThrow(
      'INLINE_SOURCE_CHANGED',
    )
  })
  it('rejects byte count changes even when the source hash matches', () => {
    expect(() =>
      repairInlineRasterImagesV94('url(' + uri + ')', [
        { ...binding, sourceBytes: binding.sourceBytes + 1 },
      ]),
    ).toThrow('INLINE_BYTES_CHANGED')
  })
  it('rejects undeclared duplicate count and changed ownSVG', () => {
    expect(() => repairInlineRasterImagesV94(uri + uri, [binding])).toThrow('INLINE_SOURCE_CHANGED')
    expect(() =>
      repairInlineRasterImagesV94(uri, [{ ...binding, ownSampleSha256: '0'.repeat(64) }]),
    ).toThrow('OWN_SAMPLE_CHANGED')
  })
  it('rejects raster data in reference URL fields and unsupported image roles', () => {
    expect(() =>
      repairInlineRasterImagesV94(uri, [{ ...binding, ownSampleSourceUrl: uri }]),
    ).toThrow('INLINE_BINDING_INVALID')
    expect(() => repairInlineRasterImagesV94(uri, [{ ...binding, role: 'unreviewed' }])).toThrow(
      'INLINE_BINDING_INVALID',
    )
  })
})
