import { describe, expect, it } from 'vitest'
import { classifyCode, isGenericExampleTitle } from './codeClassification'

const analyze = (html: string, css = '', js = '') =>
  classifyCode([
    { path: '/index.html', text: html },
    { path: '/style.css', text: css },
    { path: '/script.js', text: js },
  ])
describe('코드의 구조를 이용한 분류·기본 제목 교체', () => {
  it.each([
    'here you go',
    'Sure does.',
    'Demo',
    'CodePen Embedded',
    'CodePen - Embedded Pen',
    'CodePen Embed KwgvEBz',
    'CodePen Embed 019f8fbe-2aa7-7233-9825-742aaee036fd',
    'Untitled Pen',
    '코드펜 임베디드',
    '코드펜 임베디드 abcdefg',
    'Hello World!',
    'hello, world',
    'https://codepen.io/author/pen/abcdefg',
  ])('%s는 기본 제목이다', (title) => expect(isGenericExampleTitle(title)).toBe(true))
  it.each([
    'CodePen Embed Tutorial',
    'My CodePen Experiment',
    '360 Panorama Video Embed',
    'Spinning Hello World',
    '내가 붙인 제목',
  ])('%s는 보존할 제목이다', (title) => expect(isGenericExampleTitle(title)).toBe(false))
  it('폼 안 SVG 아이콘을 그래픽·아트로 오분류하지 않는다', () => {
    expect(analyze('<form><input><svg><path/><circle/></svg></form>').section).toBe('form')
  })
  it('실제 메뉴 링크와 여러 이미지의 구조로 영역을 구분한다', () => {
    expect(analyze('<nav><a>A</a><a>B</a></nav>').section).toBe('navigation')
    expect(analyze('<div class="gallery"><img><img><img></div>').section).toBe('gallery')
    expect(analyze('<div class="slider"><img><img></div>').section).toBe('slider')
  })
  it('입체 그래픽은 Hero를 추측하지 않고 그래픽·아트로 분류한다', () => {
    const result = analyze(
      '<title>CodePen Embedded</title><div class="sphere"></div>',
      '',
      'const mesh = new THREE.Mesh(); requestAnimationFrame(render)',
    )
    expect(result.section).toBe('graphics')
    expect(result.tags).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ axis: 'technology', key: 'threejs' }),
        expect.objectContaining({ axis: 'technology', key: 'webgl' }),
      ]),
    )
    expect(result.suggestedTitle).toBe('3D 구체 애니메이션')
    expect(result.tags.some((t) => t.key === 'hero')).toBe(false)
    expect(result.basis).toBe('code-structure-inference')
  })
  it('CSS 로더·호버 버튼·글자 애니메이션은 각 용도로 분류한다', () => {
    expect(
      analyze('<div class="loader"></div>', '@keyframes spin{} .loader{animation:spin 1s infinite}')
        .section,
    ).toBe('loading')
    expect(analyze('<button>Push</button>', 'button:hover{transform:scale(1.1)}').section).toBe(
      'button',
    )
    const text = analyze(
      '<h1 class="text">Hi</h1>',
      '',
      'gsap.to(".text",{scrollTrigger: "h1", stagger:0.1})',
    )
    expect(text.section).toBe('text')
    expect(text.tags).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'gsap' }),
        expect.objectContaining({ key: 'scroll' }),
        expect.objectContaining({ key: 'stagger' }),
      ]),
    )
  })
  it('주석과 코드 문자열에 있는 HTML을 실제 UI 구조로 보지 않는다', () => {
    const result = analyze(
      '<!-- <form><input></form> --><script>const template="<form><input></form>";</script><div>plain</div>',
    )
    expect(result.section).toBe(null)
    expect(result.unresolvedReason).toBe('INSUFFICIENT_CODE_STRUCTURE')
  })
  it('그래픽의 조작 폼과 게임 메뉴를 예제의 주 용도로 오인하지 않는다', () => {
    const result = analyze(
      '<canvas id="game"></canvas><nav><a>Start</a><a>Help</a></nav><input><input>',
      '',
      'const context=canvas.getContext("2d");',
    )
    expect(result.section).toBe('graphics')
    expect(
      analyze('<h1>작품 소개</h1><button>다시 그리기</button>', 'button:hover{color:red}').section,
    ).not.toBe('button')
  })
  it('보관된 자체 CSS 파일은 분석하되 vendor 폴더와 구분한다', () => {
    const result = classifyCode([
      { path: '/index.html', text: '<div class="ghost"></div>' },
      {
        path: '/__codepen_assets__/abc.css',
        text: '@keyframes drift{} .ghost{width:20px;height:30px;animation:drift 2s infinite;background:linear-gradient(red,blue)}',
      },
    ])
    expect(result.section).toBe('graphics')
  })
  it('벤더 파일만 포함됐다는 이유로 기술 사용을 확정하지 않는다', () => {
    const result = classifyCode([
      { path: '/__vendors__/gsap/main.js', text: 'gsap.to("x",{})' },
      { path: '/index.html', text: '<div>plain</div>' },
    ])
    expect(result.tags).toEqual([])
  })
  it('새 유입분은 표와 브라우저 기본 상호작용, 포인터 그래픽의 근거를 구분한다', () => {
    expect(analyze('<table><tr></tr><tr></tr></table>').section).toBe('dashboard')
    expect(analyze('<marquee>모션</marquee>')).toMatchObject({
      section: 'text',
      tags: expect.arrayContaining([expect.objectContaining({ key: 'html' })]),
    })
    expect(
      analyze('<div class="cursor"></div>', '', 'document.addEventListener("pointermove", move)'),
    ).toMatchObject({
      section: 'graphics',
      tags: expect.arrayContaining([expect.objectContaining({ key: 'javascript' })]),
    })
  })
  it('실제 문서 제목은 유지하고 기본 제목만 설명 가능한 이름으로 바꾼다', () => {
    expect(
      analyze('<title>CodePen - Orbit Clock</title><svg><circle/><path/></svg>').suggestedTitle,
    ).toBe('Orbit Clock')
    expect(
      analyze('<title>CodePen Embed Abc1234</title><svg class="flower"><circle/><path/></svg>')
        .suggestedTitle,
    ).toBe('SVG 꽃 예제')
  })
})
