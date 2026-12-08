// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  reconstructionImage,
  rewriteReconstructionImages,
} from '../../scripts/reconstruction-images.mjs'

describe('재구성 샘플 이미지의 제한된 교체', () => {
  it('폐지된 이미지 URL만 결정적인 로컬 SVG로 바꾸고 실행 코드는 유지한다', () => {
    const url = 'https://source.unsplash.com/abcdef/485x900'
    const sample = reconstructionImage(url)
    expect(sample.bytes.toString()).toContain('width="485" height="900"')
    expect(sample.bytes.toString()).not.toContain('<script')
    expect(sample.bytes.equals(reconstructionImage(url).bytes)).toBe(true)
    expect(rewriteReconstructionImages(url + 'n', [url], '/runtime/demo/r1')).toBe(url + 'n')
    const original = `<img src="${url}"><script>startAnimation()</script>`
    expect(rewriteReconstructionImages(original, [url], '/runtime/demo/r1')).toBe(
      `<img src="/runtime/demo/r1${sample.path}"><script>startAnimation()</script>`,
    )
    expect(() => reconstructionImage('https://example.com/run.js')).toThrow(
      'UNSUPPORTED_RECONSTRUCTION_IMAGE',
    )
    expect(() => reconstructionImage('https://source.unsplash.com.evil.test/x')).toThrow(
      'UNSUPPORTED_RECONSTRUCTION_IMAGE',
    )
  })
  it('새 placeholder 방식만 URL의 실제 비율을 쓰고 기존 패키지는 유지한다', () => {
    for (const [url, width, height] of [
      ['https://picsum.photos/id/237/200/300', 200, 300],
      ['https://picsum.photos/seed/demo/320/240', 320, 240],
      ['https://placehold.co/640x360/png', 640, 360],
      ['https://i.pravatar.cc/120', 120, 120],
    ] as const) {
      expect(reconstructionImage(url, 'sized-placeholder-v2').bytes.toString()).toContain(
        'width="' + width + '" height="' + height + '"',
      )
    }
    const url = 'https://picsum.photos/200/300'
    expect(reconstructionImage(url, 'landscape-v1').bytes.toString()).toContain(
      'width="900" height="600"',
    )
    expect(() =>
      reconstructionImage('https://picsum.photos.evil.test/200/300', 'sized-placeholder-v2'),
    ).toThrow()
    expect(() => reconstructionImage(url, 'unknown')).toThrow('UNSUPPORTED_SAMPLE_GENERATOR')
  })
})
