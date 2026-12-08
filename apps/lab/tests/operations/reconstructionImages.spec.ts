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
})
