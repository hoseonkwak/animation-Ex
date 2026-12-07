import {
  upgradeResourceTransport,
  extractEmbeddedFonts,
  containMobileLayout,
} from '../../scripts/snapshot-assets.mjs'
import { describe, expect, it } from 'vitest'
import { runInNewContext } from 'node:vm'
import {
  dynamicAssetPath,
  rewriteSnapshotAssets,
  resolveStylesheetUrls,
} from '../../scripts/snapshot-assets.mjs'
import {
  extractLegacyPreview,
  extractLegacyDependency,
  legacyPreviewUrl,
  legacyRedirectUrl,
  loopGuard,
  storageGuard,
} from '../../scripts/legacy-preview.mjs'

const source = `<!doctype html><html><head>
<link rel="canonical" href="https://codepen.io/creator/pen/abc123">
<link rel="icon" href="https://cpwebassets.codepen.io/favicon.ico">
<script src="https://cpwebassets.codepen.io/assets/common/stopExecutionOnTimeout-fixture.js"></script>
<style>.box{animation:spin 1s linear infinite}</style>
</head><body><div class="box">Example</div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script>
<script id="rendered-js">for(let i=0;i<4;i++){if(window.CP.shouldStopExecution(0))break;}window.CP.exitedLoop(0);</script>
</body></html>`
const wrap = (html: string) =>
  `<iframe class="result-iframe" srcdoc="${html.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"></iframe>`

describe('공개 구형 실행 문서 확보', () => {
  it('알려진 Embed만 공식 익명 실행 주소로 변환한다', () => {
    expect(legacyPreviewUrl('https://codepen.io/creator/embed/abc123?default-tab=result')).toBe(
      'https://cdpn.io/creator/fullpage/abc123?anon=true&view=',
    )
    expect(() => legacyPreviewUrl('https://other.example/creator/embed/abc123')).toThrow(
      'INVALID_PEN_REFERENCE',
    )
    expect(() => legacyPreviewUrl('https://codepen.io/creator/embed/a/b')).toThrow(
      'INVALID_PEN_REFERENCE',
    )
    expect(
      legacyRedirectUrl(
        'https://cdpn.io/creator/fullpage/old?anon=true',
        '/creator/fullpage/new?anon=true',
      ),
    ).toBe('https://cdpn.io/creator/fullpage/new?anon=true')
    expect(() =>
      legacyRedirectUrl('https://cdpn.io/creator/fullpage/old', 'https://codepen.io/login'),
    ).toThrow('COMPILED_REDIRECT_OUTSIDE_PUBLIC_PREVIEW')
  })
  it('정확한 Pen의 컴파일 코드와 외부 의존성을 보존하고 플랫폼 의존성만 교체한다', () => {
    const result = extractLegacyPreview(wrap(source), 'abc123')
    expect(result.canonicalUrl).toBe('https://codepen.io/creator/pen/abc123')
    expect(result.html).toContain('<div class="box">Example</div>')
    expect(result.html).toContain('.box{animation:spin 1s linear infinite}')
    expect(result.html).toContain('window.CP.shouldStopExecution(0)')
    expect(result.html).toContain('LOOP_TIME_LIMIT_EXCEEDED')
    expect(result.html).not.toContain('cpwebassets.codepen.io')
    expect(result.origins).toContain('https://cdn.jsdelivr.net')
    expect(() => extractLegacyPreview(wrap(source), 'another')).toThrow(
      'COMPILED_PEN_IDENTITY_MISMATCH',
    )
    expect(() => extractLegacyPreview('<h1>Sign in</h1>', 'abc123')).toThrow(
      'COMPILED_SRCDOC_MISSING',
    )
    expect(() =>
      extractLegacyPreview(
        wrap(
          '<html><head><link rel="canonical" href="https://codepen.io/creator/pen/abc123"></head><body></body></html>',
        ),
        'abc123',
      ),
    ).toThrow('COMPILED_AUTHOR_CODE_EMPTY')
    expect(
      extractLegacyPreview(
        wrap(source.replace('https://cdn.jsdelivr.net', '//cdn.jsdelivr.net')),
        'abc123',
      ).origins,
    ).toContain('https://cdn.jsdelivr.net')
  })
  it('고정 시계에서도 무한 반복을 실제로 중지하고 정상 종료한 반복문은 초기화한다', () => {
    expect(() =>
      runInNewContext(
        loopGuard + ';while(true){CP.shouldStopExecution(0)}',
        { performance: { now: () => 0 } },
        { timeout: 1500 },
      ),
    ).toThrow('LOOP_TIME_LIMIT_EXCEEDED')
    expect(
      runInNewContext(
        loopGuard + ';CP.shouldStopExecution(1);CP.exitedLoop(1);CP.shouldStopExecution(1)',
        { performance: { now: () => 0 } },
        { timeout: 1500 },
      ),
    ).toBe(false)
  })
  it('연결된 Pen의 코드만 추출하고 다른 Pen이나 빈 코드를 의존성으로 채택하지 않는다', () => {
    const script = extractLegacyDependency(wrap(source), 'abc123', '.js')
    expect(script.code).toContain('window.CP.exitedLoop(0)')
    expect(script.code).toContain('LOOP_TIME_LIMIT_EXCEEDED')
    expect(script.code).not.toContain('<div')
    expect(extractLegacyDependency(wrap(source), 'abc123', '.css').code).toBe(
      '.box{animation:spin 1s linear infinite}',
    )
    expect(() => extractLegacyDependency(wrap(source), 'other', '.js')).toThrow(
      'COMPILED_PEN_IDENTITY_MISMATCH',
    )
    expect(() =>
      extractLegacyDependency(
        wrap(source.replace(/<script id="rendered-js">[\s\S]*?<\/script>/, '')),
        'abc123',
        '.js',
      ),
    ).toThrow('COMPILED_DEPENDENCY_EMPTY')
  })
  it('공개 응답에서 확인한 같은 제작자의 구형 ID→UUID 별칭만 허용하고 증거를 남긴다', () => {
    const uuid = '015fda7e-34a8-7bb1-ac57-6f2a06ee7584'
    const aliased = wrap(source.replace('/creator/pen/abc123', '/editor/creator/pen/' + uuid))
    expect(() => extractLegacyPreview(aliased, 'abc123')).toThrow('COMPILED_PEN_IDENTITY_MISMATCH')
    const recovered = extractLegacyPreview(
      aliased,
      'abc123',
      'https://cdpn.io/creator/fullpage/abc123?anon=true',
    )
    expect(recovered.aliasEvidence).toMatchObject({ fromPenId: 'abc123', toPenId: uuid })
    expect(() =>
      extractLegacyPreview(aliased, 'abc123', 'https://cdpn.io/other/fullpage/abc123'),
    ).toThrow('COMPILED_PEN_IDENTITY_MISMATCH')
    expect(() =>
      extractLegacyPreview(aliased, 'wrong', 'https://cdpn.io/creator/fullpage/abc123'),
    ).toThrow('COMPILED_PEN_IDENTITY_MISMATCH')
  })
  it('불투명 iframe의 저장소 오류에만 독립된 임시 저장소를 제공하고 격리와 용량 제한을 유지한다', () => {
    const context = { DOMException }
    const result = runInNewContext(
      `Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('opaque origin')},configurable:true});${storageGuard};localStorage.setItem('theme','dark');[localStorage.getItem('theme'),sessionStorage.getItem('theme'),localStorage.length]`,
      context,
    )
    expect(Array.from(result)).toEqual(['dark', null, 1])
    expect(() =>
      runInNewContext(storageGuard + `;localStorage.setItem('large','x'.repeat(1048577))`, {
        DOMException,
      }),
    ).toThrow('Preview storage limit')
    expect(runInNewContext(storageGuard + `;localStorage.getItem('theme')`, { DOMException })).toBe(
      null,
    )
    const native = { length: 0, marker: 'native' }
    expect(runInNewContext(storageGuard + `;localStorage.marker`, { localStorage: native })).toBe(
      'native',
    )
  })
  it('실제로 관측한 동적 에셋은 내부 허용 파일 경로로 바꾸고 쿼리·외부 호스트·위험 경로는 별칭으로 만들지 않는다', () => {
    const prefix = '/runtime/example/version'
    const url = 'https://assets.codepen.io/123/door.png'
    const alias = dynamicAssetPath(url)
    expect(alias).toBe('/__dynamic_assets__/assets.codepen.io/123/door.png')
    const script = rewriteSnapshotAssets(
      'const base="https://assets.codepen.io/123/";base+"door.png"',
      [],
      prefix,
      ['https://assets.codepen.io'],
    )
    expect(runInNewContext(script)).toBe(prefix + alias)
    expect(
      runInNewContext(
        rewriteSnapshotAssets(
          'const host="https://assets.codepen.io";host+"/123/door.png"',
          [],
          prefix,
          ['https://assets.codepen.io'],
        ),
      ),
    ).toBe(prefix + alias)
    expect(
      rewriteSnapshotAssets(
        '<img src="//assets.codepen.io/123/door.png">',
        [{ sourceUrl: url, path: '/cached.png' }],
        prefix,
      ),
    ).toContain('src="' + prefix + '/cached.png"')
    for (const invalid of [
      'https://example.com/a.png',
      'https://assets.codepen.io/123/a.png?width=100',
      'https://assets.codepen.io/123/CON.png',
      'https://assets.codepen.io/123/a%2Fb.png',
      'http://assets.codepen.io/a.png',
    ])
      expect(dynamicAssetPath(invalid)).toBe(null)
    expect(() => rewriteSnapshotAssets('', [], prefix, ['https://example.com'])).toThrow(
      'INVALID_DYNAMIC_ASSET_ORIGIN',
    )
  })
  it('복사한 외부 CSS의 상대 폰트·이미지 주소를 원래 CSS 위치로 해석한다', () => {
    const text =
      '.a{background:url(../image.png)}@font-face{src:url("./font.woff2")} .b{mask:url(#shape);background:url(data:image/png;base64,AA==)}'
    const result = resolveStylesheetUrls(text, 'https://assets.codepen.io/123/css/style.css')
    expect(result).toContain('url("https://assets.codepen.io/123/image.png")')
    expect(result).toContain('url("https://assets.codepen.io/123/css/font.woff2")')
    expect(result).toContain('url(#shape)')
    expect(result).toContain('url(data:image/png;base64,AA==)')
  })
})

it('기존 CDN의 경로와 버전을 보존해 HTTPS로 바꾸되 SVG namespace·외부 호스트·로컬 주소는 보존한다', () => {
  const input =
    '<svg xmlns="http://www.w3.org/2000/svg"></svg><script src="http://cdnjs.cloudflare.com/ajax/libs/jquery/2.1.3/jquery.min.js"></script>'
  const result = upgradeResourceTransport(input)
  expect(result.text).toContain('https://cdnjs.cloudflare.com/ajax/libs/jquery/2.1.3/jquery.min.js')
  expect(result.text).toContain('http://www.w3.org/2000/svg')
  expect(result.origins).toEqual(['https://cdnjs.cloudflare.com'])
  const other = 'http://127.0.0.1/a http://cdnjs.cloudflare.com.evil.example/a http://example.com/a'
  expect(upgradeResourceTransport(other)).toEqual({ text: other, origins: [] })
})

it('프로토콜 상대 CDN을 로컬 HTTP에서도 HTTPS로 해석하고 기존 HTTPS 주소는 손대지 않는다', () => {
  const text =
    '<script src="//cdnjs.cloudflare.com/ajax/libs/jquery/2.1.3/jquery.min.js"></script>url(//fonts.googleapis.com/css?family=Test) https://unpkg.com/a.js'
  const result = upgradeResourceTransport(text)
  expect(result.text).toContain(
    'src="https://cdnjs.cloudflare.com/ajax/libs/jquery/2.1.3/jquery.min.js"',
  )
  expect(result.text).toContain('url(https://fonts.googleapis.com/css?family=Test)')
  expect(result.text).toContain(' https://unpkg.com/a.js')
  expect(result.text).not.toContain('https:https:')
})

it('이미 허용된 이미지 CDN의 프로토콜 상대 주소만 HTTPS로 고정하고 새로운 호스트를 허용하지 않는다', () => {
  const input =
    'url(//images.example.com/photo.png) url(//other.example.com/a.png) http://images.example.com/old.png'
  const result = upgradeResourceTransport(input, ['https://images.example.com'])
  expect(result.text).toBe(
    'url(https://images.example.com/photo.png) url(//other.example.com/a.png) http://images.example.com/old.png',
  )
  expect(result.origins).toEqual(['https://images.example.com'])
})

it('내장 폰트는 MIME 명칭보다 실제 형식을 확인하고 같은 바이트를 중복 없이 추출한다', () => {
  const bytes = Buffer.from('wOF2font-bytes')
  const uri = 'data:font/ttf;charset=utf-8;base64,' + bytes.toString('base64')
  const result = extractEmbeddedFonts(`a{src:url('${uri}')}b{src:url('${uri}')}`)
  expect(result.files).toHaveLength(1)
  expect(result.files[0]!.path).toMatch(/\/[a-f0-9]{64}\.woff2$/)
  expect(result.files[0]!.bytes).toEqual(bytes)
  const applicationUri = uri.replace('font/ttf', 'application/font-ttf')
  expect(extractEmbeddedFonts(applicationUri).files[0]!.bytes).toEqual(bytes)
  const legacyUri = uri.replace('font/ttf', 'font/x-font-woff')
  expect(extractEmbeddedFonts(legacyUri).files[0]!.bytes).toEqual(bytes)
  expect(result.replacements.get(uri)).toBe(result.files[0]!.path)
  expect(extractEmbeddedFonts('data:font/woff;base64,SGVsbG8=')).toEqual({
    files: [],
    replacements: new Map(),
  })
  expect(extractEmbeddedFonts('data:text/javascript;base64,d09GMg==').files).toHaveLength(0)
})

it('일반 HTTP 에셋은 원본에서 실제 성공한 정확한 HTTPS 주소에 한해서만 바꾼다', () => {
  const input =
    'url(http://media.example.com/old.svg) url(http://media.example.com/old.svg-extra) url(http://media.example.com/other.svg)'
  const result = upgradeResourceTransport(
    input,
    ['https://media.example.com'],
    ['https://media.example.com/old.svg'],
  )
  expect(result.text).toBe(
    'url(https://media.example.com/old.svg) url(http://media.example.com/old.svg-extra) url(http://media.example.com/other.svg)',
  )
  expect(upgradeResourceTransport(input, [], ['https://media.example.com/old.svg']).text).toBe(
    input,
  )
})

it('모바일 폭 수선은 작은 viewport에만 적용하고 콘텐츠를 감추거나 삭제하지 않는다', () => {
  const original = '<html><body><main><canvas></canvas><p>keep this text</p></main></body></html>'
  const repaired = containMobileLayout(original)
  expect(repaired).toContain('@media(max-width:640px)')
  expect(repaired).toContain('<main><canvas></canvas><p>keep this text</p></main>')
  expect(repaired).not.toMatch(/overflow|display\s*:\s*none|visibility|clip-path/)
  const fullDocument =
    '<html><head><title>Pen</title></head><body><main>unchanged body order</main></body></html>'
  expect(containMobileLayout(fullDocument).split('<body>')[1]).toBe(fullDocument.split('<body>')[1])
  const pan = containMobileLayout(fullDocument, 'mobile-horizontal-pan-v1')
  expect(pan).toContain('overflow-x:auto')
  expect(pan).not.toMatch(/hidden|\bclip\b|display\s*:\s*none/)
  expect(pan.split('<body>')[1]).toBe(fullDocument.split('<body>')[1])
  const desktopPan = containMobileLayout(fullDocument, 'all-width-horizontal-pan-v1')
  expect(desktopPan).not.toContain('@media')
  expect(desktopPan).toContain('overflow-x:auto')
  expect(desktopPan).not.toMatch(/hidden|\bclip\b|display\s*:\s*none/)
  expect(desktopPan.split('<body>')[1]).toBe(fullDocument.split('<body>')[1])
  expect(() => containMobileLayout(fullDocument, 'unknown')).toThrow(
    'UNSUPPORTED_RESPONSIVE_REPAIR',
  )
})

it('폰트 라이브러리의 짧은 패키지 URL이 긴 CSS 주소나 다른 버전을 덮어쓰지 않는다', () => {
  const base = 'https://unpkg.com/phosphor-icons'
  const css = base + '@1.4.2/src/css/icons.css'
  const input =
    '<script src="' +
    base +
    '"></script><link href="' +
    css +
    '"><use href="' +
    css +
    '#glyph">const other="' +
    base +
    '@2.0.0/src/other.css"'
  const result = rewriteSnapshotAssets(
    input,
    [
      { sourceUrl: base, path: '/library.js' },
      { sourceUrl: css, path: '/icons.css' },
    ],
    '/runtime/test/version',
    [],
    true,
  )
  expect(result).toContain('src="/runtime/test/version/library.js"')
  expect(result).toContain('href="/runtime/test/version/icons.css"')
  expect(result).toContain('href="/runtime/test/version/icons.css#glyph"')
  expect(result).toContain(base + '@2.0.0/src/other.css')
  expect(result).not.toContain('library.js@')
})

it('외부 CSS의 상대 리소스를 정규화할 때 이미 내부로 추출한 폰트 주소는 보존한다', () => {
  const prefix = '/runtime/test/version'
  const css =
    '@font-face{src:url("' +
    prefix +
    '/__embedded_fonts__/font.woff")}a{background:url(../image.png)}b{src:url(/runtime/test/version-other/file.woff)}'
  const result = resolveStylesheetUrls(css, 'https://unpkg.com/package@1.0.0/css/icons.css', prefix)
  expect(result).toContain('url("' + prefix + '/__embedded_fonts__/font.woff")')
  expect(result).toContain('https://unpkg.com/package@1.0.0/image.png')
  expect(result).toContain('https://unpkg.com/runtime/test/version-other/file.woff')
  expect(result).not.toContain('https://unpkg.com/runtime/test/version/__embedded_fonts__')
})
