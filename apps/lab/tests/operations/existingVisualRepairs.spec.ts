// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  findUnusedGsapScripts,
  removeUnusedVisualScripts,
} from '../../scripts/repair-existing-visuals.mjs'

describe('기존 시각 예제의 불필요한 플러그인 수선', () => {
  it('실제로 참조한 플러그인·core·인라인 작성 코드는 보존한다', () => {
    const html =
      '<script src="https://cdn.test/gsap.min.js"></script><script src="https://cdn.test/ScrollTrigger.min.js"></script><script src="https://cdn.test/DrawSVGPlugin3.min.js"></script><script>gsap.to(".shape",{scrollTrigger:{trigger:".shape"},x:100})</script>'
    expect(findUnusedGsapScripts(html)).toEqual([
      { name: 'DrawSVGPlugin', url: 'https://cdn.test/DrawSVGPlugin3.min.js' },
    ])
    expect(findUnusedGsapScripts(html, ['gsap.to(path,{drawSVG:"50%"})'])).toEqual([])
  })
  it('선언한 URL/로컬 자산 태그만 제거하며 inline script와 다른 URL은 유지한다', () => {
    const html =
      '<script src="/runtime/a/old/plugin.js"></script><script src="https://cdn.test/plugin.js?keep=true"></script><script>runAnimation()</script>'
    const result = removeUnusedVisualScripts(
      html,
      { removeScriptUrls: ['https://cdn.test/plugin.js'], removeAssetPaths: ['/plugin.js'] },
      '/runtime/a/new',
      '/runtime/a/old',
    )
    expect(result).not.toContain('src="/runtime/a/old/plugin.js"')
    expect(result).toContain('https://cdn.test/plugin.js?keep=true')
    expect(result).toContain('<script>runAnimation()</script>')
  })
})

it('직접 만든 샘플은 외부 이미지나 스크립트를 참조하지 않고 URL 경계를 보존한다', async () => {
  const { existingVisualSampleImage, replaceExistingVisualImages } =
    await import('../../scripts/repair-existing-visuals.mjs')
  for (const role of ['landscape', 'avatar', 'nutrition', 'pattern', 'symbol', 'sparks']) {
    const image = existingVisualSampleImage('https://example.com/picture.jpg', role)
    expect(image.bytes.toString()).toContain('<svg')
    expect(image.bytes.toString()).not.toMatch(/<script|<foreignObject|<image[^>]+href="https?:/i)
    expect(image.path).toMatch(/^\/__sample_visual_images__\/[a-f0-9]{20}[.]svg$/)
  }
  const repair = {
    sourceUrl: 'https://picsum.photos/100/100?image=1',
    role: 'landscape',
    aliases: [],
    assetPaths: [],
  }
  expect(
    replaceExistingVisualImages(
      'url(https://picsum.photos/100/100?image=10)',
      [repair],
      '/new',
      '/old',
    ),
  ).toBe('url(https://picsum.photos/100/100?image=10)')
  expect(
    replaceExistingVisualImages(
      'url(https://picsum.photos/100/100?image=1)',
      [repair],
      '/new',
      '/old',
    ),
  ).toContain('/new/__sample_visual_images__/')
})

it('정식 GSAP 배포본을 순서대로 넣고 원본 동작 코드와 다른 라이브러리는 보존한다', async () => {
  const { replaceExistingVisualGsap } = await import('../../scripts/repair-existing-visuals.mjs')
  const text =
    '<head><script src="https://cdn.test/jquery.js"></script><script src="https://cdn.test/gsap-old.js"></script><script src="/old/plugin.js"></script></head><script>animateOriginalShapes()</script>'
  const vendor = {
    files: [{ filename: 'gsap.min.js' }, { filename: 'CustomEase.min.js' }],
    managedScriptUrls: ['https://cdn.test/gsap-old.js'],
    managedAssetPaths: ['/plugin.js'],
  }
  const output = replaceExistingVisualGsap(text, vendor, '/new', '/old')
  expect(output).toContain('https://cdn.test/jquery.js')
  expect(output).toContain('<script>animateOriginalShapes()</script>')
  expect(output).not.toContain('gsap-old.js')
  expect(output).not.toContain('src="/old/plugin.js"')
  expect(output.indexOf('/new/__gsap_vendor__/gsap.min.js')).toBeLessThan(
    output.indexOf('/new/__gsap_vendor__/CustomEase.min.js'),
  )
})
