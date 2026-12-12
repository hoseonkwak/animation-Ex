// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import {
  acquireAutomaticSnapshot,
  applyAutomaticSourceEdits,
} from '../../scripts/automatic-snapshot-acquisition.mjs'

const uuid = '01a187ae-e212-756d-8f6c-a76c594987bf',
  origin = `https://${uuid}.codepenusercontent.com`
const target = {
  slug: 'automatic-fixture',
  canonicalUrl: `https://codepen.io/editor/example/pen/${uuid}`,
  creatorName: 'Example creator',
  licenseCode: 'MIT',
  candidateId: 'candidate-fixture',
  candidateVersion: 3,
}
const directories: string[] = []
afterEach(async () => {
  for (const dir of directories.splice(0)) {
    const resolved = path.resolve(dir)
    if (
      path.dirname(resolved) !== path.resolve(tmpdir()) ||
      !path.basename(resolved).startsWith('kwak-automatic-')
    )
      throw Error('UNSAFE_TEST_CLEANUP')
    await rm(resolved, { recursive: true, force: true })
  }
})
const H = (b: string | Buffer) => createHash('sha256').update(b).digest('hex')
async function run(
  fixtures: Record<string, string | Response>,
  extra: Record<string, unknown> = {},
) {
  const directory = await mkdtemp(path.join(tmpdir(), 'kwak-automatic-'))
  directories.push(directory)
  const fetcher = vi.fn(async (url: string) => {
    const entry = fixtures[url] ?? fixtures[new URL(url).pathname]
    if (entry instanceof Response) return entry.clone()
    if (typeof entry === 'string')
      return new Response(entry, {
        headers: {
          'content-type': url.endsWith('.css')
            ? 'text/css'
            : /\.m?js$/.test(url)
              ? 'application/javascript'
              : url.endsWith('.svg')
                ? 'image/svg+xml'
                : 'text/html',
        },
      })
    return new Response('missing', { status: 404, headers: { 'content-type': 'text/plain' } })
  })
  const retryWait = vi.fn(async () => {}),
    blockedOrigins = new Set<string>()
  const result = await acquireAutomaticSnapshot(
    { ...target, leaseToken: 'lease-must-not-be-persisted' },
    { directory, fetcher, retryWait, blockedOrigins, ...extra },
  )
  return { result, fetcher, retryWait, directory, blockedOrigins }
}
const html =
  '<html><head><style>.ball{animation:move 1s infinite}@keyframes move{to{transform:translateX(20px)}}</style></head><body><svg viewBox="0 0 40 40"><circle class="ball" cx="10" cy="10" r="5"/></svg></body></html>'

describe('자동 UUID 원문 확보와 격리 포장', () => {
  it.each([
    new Response('{"message":"not source"}', { headers: { 'content-type': 'application/json' } }),
    new Response('', { headers: { 'content-type': 'text/html' } }),
    new Response('<html><title>Sign in</title></html>', {
      headers: { 'content-type': 'text/html' },
    }),
  ])('비 HTML·빈 응답·로그인 문서를 코드 확보 수에 포함하지 않는다', async (response) => {
    const { result } = await run({ '/index.html': response })
    expect(result.status).toBe('held')
    expect(result).not.toHaveProperty('sourceAcquired')
  })
  it('순수 HTML/CSS/SVG를 원문 보존·MIT 고지·결정적 SHA로 포장하고 lease를 저장하지 않는다', async () => {
    const { result, fetcher } = await run({ '/index.html': html })
    expect(result.status).toBe('acquired')
    if (result.status !== 'acquired') return
    const a = result.artifact
    expect(a.origins).toEqual([])
    expect(a.entryDocument).toBe('index')
    expect(a.referenceUrl).toBe(origin + '/index.html')
    expect(a.provenance.candidateVersion).toBe(3)
    expect(JSON.stringify(a)).not.toContain('lease-must-not-be-persisted')
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(
      await readFile(path.join(a.provenance.sourceDirectory, 'files/index.html'), 'utf8'),
    ).toBe(html)
    const packaged = await readFile(path.join(a.directory, 'index.html'), 'utf8')
    expect(packaged).toContain(`<base href="/runtime/${a.slug}/${a.version}/index.html">`)
    const transform = a.provenance.fileTransforms.find(
      (f: { path: string }) => f.path === '/index.html',
    )
    expect(applyAutomaticSourceEdits(html, transform.edits)).toBe(packaged)
    expect(a.sourceSignature).toBe(
      H(
        JSON.stringify(
          a.provenance.sourceFiles.map(({ path, sha256 }: { path: string; sha256: string }) => ({
            path,
            sha256,
          })),
        ),
      ),
    )
    expect(a.artifactSha256).toBe(H(JSON.stringify(a.files)))
    expect(await readFile(path.join(a.directory, 'LICENSE.txt'), 'utf8')).toContain(
      target.creatorName,
    )
    const manifest = JSON.parse(
      await readFile(path.join(a.directory, 'SOURCE_MANIFEST.json'), 'utf8'),
    )
    expect(manifest).toMatchObject({
      slug: a.slug,
      version: a.version,
      canonicalUrl: target.canonicalUrl,
      sourceSignature: a.sourceSignature,
      licenseCode: 'MIT',
    })
    const second = await run({ '/index.html': html })
    expect(second.result.status).toBe('acquired')
    if (second.result.status === 'acquired') {
      expect(second.result.artifact.version).toBe(a.version)
      expect(second.result.artifact.artifactSha256).toBe(a.artifactSha256)
    }
  })
  it('HTML/CSS/상대 module import와 export·동적 literal import를 재귀 포장한다', async () => {
    const fixtures = {
      '/index.html':
        '<html><head><link rel="stylesheet" href="./main.css"></head><body><script type="module" src="./main.js"></script></body></html>',
      '/main.css': '@import "./theme.css";body{background:url("./art.svg#shape")}',
      '/theme.css': 'body{color:tomato}',
      '/art.svg': '<svg xmlns="http://www.w3.org/2000/svg" id="shape"/>',
      '/main.js': 'import "./part.js"; export {value} from "./exports.js"; import("./lazy.js");',
      '/part.js': 'document.body.dataset.ready="yes"',
      '/exports.js': 'export const value=2',
      '/lazy.js': 'export default 3',
    }
    const { result, fetcher } = await run(fixtures)
    expect(result.status).toBe('acquired')
    if (result.status !== 'acquired') return
    const a = result.artifact,
      prefix = `/runtime/${a.slug}/${a.version}`
    expect(fetcher).toHaveBeenCalledTimes(8)
    expect(await readFile(path.join(a.directory, 'main.css'), 'utf8')).toContain(
      `url("${prefix}/art.svg#shape")`,
    )
    expect(await readFile(path.join(a.directory, 'main.js'), 'utf8')).toContain(
      `import "${prefix}/part.js"`,
    )
  })
  it('a href와 preconnect는 실행 의존성으로 다운로드하지 않는다', async () => {
    const { result, fetcher } = await run({
      '/index.html':
        '<html><head><link rel="preconnect" href="https://fonts.example.com"></head><body><a href="https://outside.example.com">Reference</a></body></html>',
    })
    expect(result.status).toBe('acquired')
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it.each(['https://cdn.example.com/a.js', 'https://fonts.googleapis.com/font.css'])(
    '외부 자원은 요청하지 않고 보류한다: %s',
    async (url) => {
      const { result, fetcher } = await run({
        '/index.html': `<html><head><script src="${url}"></script></head><body>Test</body></html>`,
      })
      expect(result).toMatchObject({ status: 'held', code: 'EXTERNAL_RESOURCE_NOT_BUNDLED' })
      expect(fetcher).toHaveBeenCalledTimes(1)
    },
  )
  it.each([403, 429])(
    '접근 차단 %i 이후 retry나 compile 대체 요청을 하지 않는다',
    async (status) => {
      const { result, fetcher, retryWait } = await run({
        '/index.html': '<html><head></head><body><script src="./main.js"></script></body></html>',
        '/main.js': new Response('blocked', { status }),
      })
      expect(result).toMatchObject({
        status: 'held',
        code: 'SOURCE_ACCESS_BLOCKED',
        blockedOrigin: origin,
      })
      expect(fetcher).toHaveBeenCalledTimes(2)
      expect(retryWait).not.toHaveBeenCalled()
      expect(fetcher.mock.calls.every(([u]) => !u.includes('.codepen.dev'))).toBe(true)
    },
  )
  it('raw JS404에만 같은 UUID의 관측한 path compiled 파일을 사용한다', async () => {
    const { result, fetcher } = await run({
      '/index.html': '<html><head></head><body><script src="./main.js"></script></body></html>',
      [`https://${uuid}.codepen.dev/main.js`]: 'document.body.dataset.ready="yes"',
    })
    expect(result.status).toBe('acquired')
    expect(fetcher.mock.calls.map((x) => x[0])).toEqual([
      origin + '/index.html',
      origin + '/main.js',
      `https://${uuid}.codepen.dev/main.js`,
    ])
    if (result.status === 'acquired')
      expect(
        result.artifact.provenance.sourceFiles.find((f: { path: string }) => f.path === '/main.js')
          .compiledFallback,
      ).toBe(true)
  })
  it.each([
    ['<html><title>Not found</title></html>', 'text/html'],
    ['<!doctype html><html>404</html>', 'application/javascript'],
  ])('200 HTML 오류를 JS코드로 저장하거나 compile 대체하지 않는다', async (body, type) => {
    const { result, fetcher } = await run({
      '/index.html': '<html><head></head><body><script src="./main.js"></script></body></html>',
      '/main.js': new Response(body, { headers: { 'content-type': type } }),
    })
    expect(result).toMatchObject({ status: 'held', code: 'RESOURCE_HTML_MASQUERADE' })
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
  it.each([
    '../main.js',
    '/a/../main.js',
    '/%2e%2e/main.js',
    '/a/.env',
    '/CON.js',
    '/main.js?token=private',
  ])('안전하지 않은 경로·비밀 참조는 요청 전에 거절한다: %s', async (url) => {
    const { result, fetcher } = await run({
      '/index.html': `<html><head></head><body><script src="${url}"></script></body></html>`,
    })
    expect(result.status).toBe('held')
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it.each([
    'import gsap from "gsap"',
    'import(variable)',
    'new Function("return 1")',
    'fetch("https://api.example.com/data")',
  ])('미지원 import/동적 자원·eval은 성공으로 처리하지 않는다', async (code) => {
    const { result } = await run({
      '/index.html': `<html><head></head><body><script type="module">${code}</script></body></html>`,
    })
    expect(result.status).toBe('held')
  })
  it('importmap은 bare specifier를 추측해서 따라가지 않는다', async () => {
    const { result, fetcher } = await run({
      '/index.html':
        '<html><head><script type="importmap">{"imports":{"x":"./x.js"}}</script></head><body><script type="module">import "x"</script></body></html>',
    })
    expect(result).toMatchObject({ status: 'held', code: 'BARE_MODULE_SPECIFIER_UNSUPPORTED' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it.each([
    '/* This is a trial version that only works locally */',
    '/* License: non-commercial use only */',
    'const apiKey="secret-key-123456789"',
    'gtag("config", "G-TRACK")',
  ])('배포 제한·키·tracker를 보류한다', async (code) => {
    const { result } = await run({
      '/index.html': `<html><head></head><body><script>${code}</script></body></html>`,
    })
    expect(result.status).toBe('held')
  })
  it('legacy는 확인된 공개 결과 문서 한 경로만 요청하고 404를 삭제로 단정하지 않는다', async () => {
    const { result, fetcher } = await run({}, {})
    expect(result.status).toBe('held')
    const blocked = await acquireAutomaticSnapshot(
      { ...target, canonicalUrl: 'https://codepen.io/example/pen/AbCdEf' },
      { directory: directories[0], fetcher },
    )
    expect(blocked).toMatchObject({
      status: 'held',
      code: 'LEGACY_DOCUMENT_NOT_FOUND',
    })
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(fetcher.mock.calls[1]?.[0]).toBe(
      'https://cdpn.io/example/fullpage/AbCdEf?anon=true&view=',
    )
  })
  it('cross-origin redirect를 자동으로 따르지 않는다', async () => {
    const { result, fetcher } = await run({
      '/index.html': new Response(null, {
        status: 307,
        headers: { location: 'https://other.example.com/index.html' },
      }),
    })
    expect(result).toMatchObject({ status: 'held', code: 'UNAPPROVED_REDIRECT_ORIGIN' })
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({
      method: 'GET',
      redirect: 'manual',
      credentials: 'omit',
    })
  })
  it('5xx와 timeout만 5초·20초 간격으로 최대 두 번 재시도한다', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'kwak-automatic-'))
    directories.push(directory)
    const retryWait = vi.fn(async () => {}),
      fetcher = vi
        .fn()
        .mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'))
        .mockResolvedValueOnce(new Response('error', { status: 503 }))
        .mockResolvedValueOnce(new Response(html, { headers: { 'content-type': 'text/html' } }))
    const result = await acquireAutomaticSnapshot(target, {
      directory,
      fetcher,
      retryWait,
      blockedOrigins: new Set(),
    })
    expect(result.status).toBe('acquired')
    expect(retryWait.mock.calls.map((x) => x[0])).toEqual([5000, 20000])
    expect(fetcher).toHaveBeenCalledTimes(3)
  })
  it('3MiB를 넘는 파일을 보류한다', async () => {
    const { result } = await run({
      '/index.html': new Response(html, {
        headers: { 'content-type': 'text/html', 'content-length': String(3 * 1024 * 1024 + 1) },
      }),
    })
    expect(result).toMatchObject({ status: 'held', code: 'SOURCE_FILE_LIMIT' })
  })
  it('inline style URL과 data:image·SVG fragment를 로직 변경 없이 처리한다', async () => {
    const data =
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g"/></defs><rect fill="url(#g)" width="10" height="10"/></svg>',
      )
    const body =
      '<html><head><style>/* url("https://ignored.example.com/no.png") */p::before{content:"url(https://ignored.example.com/text.png)"}</style></head><body><p style="color:red;background:url(./art.svg#shape)">A</p><img src="' +
      data +
      '"><svg><use href="#local"/></svg></body></html>'
    const { result, fetcher } = await run({
      '/index.html': body,
      '/art.svg': '<svg xmlns="http://www.w3.org/2000/svg" id="shape"/>',
    })
    expect(result.status).toBe('acquired')
    expect(fetcher).toHaveBeenCalledTimes(2)
    if (result.status === 'acquired') {
      const out = await readFile(path.join(result.artifact.directory, 'index.html'), 'utf8')
      expect(out).toContain('style="color:red;background:url(&quot;/runtime/')
      expect(out).toContain(data)
      expect(out).toContain('href="#local"')
    }
  })
  it('동일 source라도 candidateVersion이 바뀌면 새 버전을 만들고 lease값은 무시한다', async () => {
    const first = await run({ '/index.html': html }),
      second = await run({ '/index.html': html }, {})
    expect(first.result.status).toBe('acquired')
    expect(second.result.status).toBe('acquired')
    if (first.result.status !== 'acquired') return
    const next = await acquireAutomaticSnapshot(
      { ...target, candidateVersion: 4, leaseToken: 'do-not-persist' },
      { directory: second.directory, fetcher: second.fetcher, blockedOrigins: new Set() },
    )
    expect(next.status).toBe('acquired')
    if (next.status === 'acquired') {
      expect(next.artifact.version).not.toBe(first.result.artifact.version)
      expect(JSON.stringify(next)).not.toContain('do-not-persist')
      expect(next.artifact.provenance).toMatchObject({
        sourceKind: 'official-codepen-snapshot',
        sourceCodeCopied: true,
        authoredReconstruction: false,
        candidateVersion: 4,
      })
    }
  })
  it('공유한 차단 origin은 다음 호출에서도 요청하지 않는다', async () => {
    const first = await run({ '/index.html': new Response('no', { status: 403 }) })
    const before = first.fetcher.mock.calls.length
    const second = await acquireAutomaticSnapshot(target, {
      directory: first.directory,
      fetcher: first.fetcher,
      blockedOrigins: first.blockedOrigins,
    })
    expect(second).toMatchObject({
      status: 'held',
      code: 'SOURCE_ORIGIN_BLOCKED',
      blockedOrigin: origin,
    })
    expect(first.fetcher).toHaveBeenCalledTimes(before)
  })
  it('404 compile fallback의 상대 import도 raw 우선으로 대조한다', async () => {
    const { result, fetcher } = await run({
      '/index.html':
        '<html><head></head><body><script type="module" src="./main.js"></script></body></html>',
      [`https://${uuid}.codepen.dev/main.js`]: 'import "./part.js";',
      [`https://${uuid}.codepen.dev/part.js`]: 'export default 1',
    })
    expect(result.status).toBe('acquired')
    expect(fetcher.mock.calls.map((x) => x[0])).toEqual([
      origin + '/index.html',
      origin + '/main.js',
      `https://${uuid}.codepen.dev/main.js`,
      origin + '/part.js',
      `https://${uuid}.codepen.dev/part.js`,
    ])
  })
  it('body timeout도 같은 URL만 5초 후 다시 요청한다', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'kwak-automatic-'))
    directories.push(directory)
    const retryWait = vi.fn(async () => {}),
      fetcher = vi
        .fn()
        .mockResolvedValueOnce(
          new Response(
            new ReadableStream({
              start(c) {
                c.error(new DOMException('body timeout', 'TimeoutError'))
              },
            }),
            { headers: { 'content-type': 'text/html' } },
          ),
        )
        .mockResolvedValueOnce(new Response(html, { headers: { 'content-type': 'text/html' } }))
    const result = await acquireAutomaticSnapshot(target, {
      directory,
      fetcher,
      retryWait,
      blockedOrigins: new Set(),
    })
    expect(result.status).toBe('acquired')
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(retryWait.mock.calls.map((x) => x[0])).toEqual([5000])
  })
  it('일반 네트워크 오류는 timeout으로 가장해 재시도하지 않는다', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'kwak-automatic-'))
    directories.push(directory)
    const fetcher = vi.fn().mockRejectedValue(new TypeError('connection reset')),
      retryWait = vi.fn(async () => {})
    expect(
      await acquireAutomaticSnapshot(target, {
        directory,
        fetcher,
        retryWait,
        blockedOrigins: new Set(),
      }),
    ).toMatchObject({ status: 'held', code: 'SOURCE_NETWORK_FAILED' })
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(retryWait).not.toHaveBeenCalled()
  })
  it('원문 파일은 38개에서 중단하여 고지 파일 포함 실행 파일을 40개 이내로 제한한다', async () => {
    const fixtures: Record<string, string> = {
      '/index.html':
        '<html><head>' +
        Array.from(
          { length: 39 },
          (_, i) => '<link rel="stylesheet" href="./a' + i + '.css">',
        ).join('') +
        '</head><body>Count</body></html>',
    }
    for (let i = 0; i < 39; i++) fixtures['/a' + i + '.css'] = 'p{color:red}'
    const { result, fetcher } = await run(fixtures)
    expect(result).toMatchObject({ status: 'held', code: 'SOURCE_FILE_COUNT_LIMIT' })
    expect(fetcher).toHaveBeenCalledTimes(38)
  })
  it('누적 원문은 10MiB에서 중단한다', async () => {
    const large = '/*' + 'x '.repeat(1325000) + '*/'
    const fixtures = {
      '/index.html':
        '<html><head>' +
        [1, 2, 3, 4].map((n) => '<link rel="stylesheet" href="./a' + n + '.css">').join('') +
        '</head><body>Bytes</body></html>',
      '/a1.css': large,
      '/a2.css': large,
      '/a3.css': large,
      '/a4.css': large,
    }
    const { result } = await run(fixtures)
    expect(result).toMatchObject({ status: 'held', code: 'SOURCE_TOTAL_LIMIT' })
  })
  it.each([
    ['<body></body>', 'SOURCE_CONTENT_EMPTY'],
    ['<h1>Hello World!</h1><script src="/empty.js"></script>', 'SOURCE_CONTENT_DEFAULT_TEMPLATE'],
  ])('기본 템플릿은 포장·런타임 승인으로 진행하지 않는다: %s', async (html, code) => {
    const { result } = await run({ '/index.html': html, '/empty.js': '' })
    expect(result).toMatchObject({ status: 'held', code })
  })
  it('빈 JS는 유효한 정적 파일로 보존하고 이미지로 가장한 HTML은 거절한다', async () => {
    const good = await run({
      '/index.html':
        '<html><head></head><body><article>Static CSS layout</article><script src="./empty.js"></script></body></html>',
      '/empty.js': '',
    })
    expect(good.result.status).toBe('acquired')
    const bad = await run({
      '/index.html': '<html><head></head><body><img src="./a.png"></body></html>',
      '/a.png': new Response('<html>error</html>', { headers: { 'content-type': 'text/html' } }),
    })
    expect(bad.result).toMatchObject({ status: 'held', code: 'RESOURCE_HTML_MASQUERADE' })
  })
  it('긴단일토큰은기존배포제한검사기의과도한backtracking전에보류한다', async () => {
    const { result } = await run({
      '/index.html':
        '<html><head><style>/*' + 'x'.repeat(1000000) + '*/</style></head><body>scan</body></html>',
    })
    expect(result).toMatchObject({ status: 'held', code: 'SOURCE_SCAN_COMPLEXITY_LIMIT' })
  })
  it('정확한 canonical editor upsell307은 따라가지 않고 Raw접근 보류로 남긴다', async () => {
    const { result, fetcher } = await run({
      '/index.html': new Response(null, {
        status: 307,
        headers: { location: target.canonicalUrl + '?upsell=live-preview-redirect-upsell' },
      }),
    })
    expect(result).toMatchObject({ status: 'held', code: 'PUBLIC_RAW_ACCESS_REQUIRED' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it('503 뒤403이 오면 두번째backoff나compiled대체없이 origin을중단한다', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'kwak-automatic-'))
    directories.push(directory)
    const fetcher = vi
        .fn()
        .mockResolvedValueOnce(new Response('busy', { status: 503 }))
        .mockResolvedValueOnce(new Response('denied', { status: 403 })),
      retryWait = vi.fn(async () => {})
    const result = await acquireAutomaticSnapshot(target, {
      directory,
      fetcher,
      retryWait,
      blockedOrigins: new Set(),
    })
    expect(result).toMatchObject({
      status: 'held',
      code: 'SOURCE_ACCESS_BLOCKED',
      blockedOrigin: origin,
    })
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(retryWait.mock.calls.map((x) => x[0])).toEqual([5000])
  })
  it('modulepreload와실제type preload는같은Pen파일만정확히포장한다', async () => {
    const { result, fetcher } = await run({
      '/index.html':
        '<html><head><link rel="modulepreload" href="./part.js"><link rel="preload" as="style" href="./main.css"></head><body>Preload</body></html>',
      '/part.js': 'export default 1',
      '/main.css': 'body{color:red}',
    })
    expect(result.status).toBe('acquired')
    expect(fetcher).toHaveBeenCalledTimes(3)
    if (result.status === 'acquired') {
      const output = await readFile(path.join(result.artifact.directory, 'index.html'), 'utf8')
      expect(output).toContain('/part.js')
      expect(output).not.toContain('href="./part.js"')
    }
  })
  it('외부preload는자체자원처럼내려받지않는다', async () => {
    const { result, fetcher } = await run({
      '/index.html':
        '<html><head><link rel="modulepreload" href="https://external.example.com/x.js"></head><body>Preload</body></html>',
    })
    expect(result).toMatchObject({ status: 'held', code: 'EXTERNAL_RESOURCE_NOT_BUNDLED' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it('사용하지않는기본Reactimportmap은전체graph확인뒤노드만제거한다', async () => {
    const map =
      '<script type="importmap">{"imports":{"react":"https://esm.sh/react@19","clsx":"https://esm.sh/clsx"}}</script>'
    const { result, fetcher } = await run({
      '/index.html':
        '<html><head>' +
        map +
        '<style>.a{animation:move 1s infinite}@keyframes move{to{opacity:.5}}</style></head><body><svg class="a"/><script type="module" src="./main.js"></script></body></html>',
      '/main.js': 'import "./part.js";document.body.dataset.ready="yes"',
      '/part.js': 'export const yes=1',
    })
    expect(result.status).toBe('acquired')
    expect(fetcher).toHaveBeenCalledTimes(3)
    if (result.status === 'acquired') {
      const a = result.artifact,
        text = await readFile(path.join(a.directory, 'index.html'), 'utf8')
      expect(text).not.toContain('type="importmap"')
      expect(text).toContain('animation:move')
      expect(
        a.provenance.fileTransforms.find((f: { path: string }) => f.path === '/index.html').edits,
      ).toContainEqual(
        expect.objectContaining({ reason: 'html-unused-importmap-remove', replacement: '' }),
      )
    }
  })
  it('하위module의bareimport가있으면기본map을삭제하지않고보류한다', async () => {
    const { result, fetcher } = await run({
      '/index.html':
        '<html><head><script type="importmap">{"imports":{"react":"https://esm.sh/react"}}</script></head><body><script type="module" src="./main.js"></script></body></html>',
      '/main.js': 'import "./part.js"',
      '/part.js': 'import React from "react"',
    })
    expect(result).toMatchObject({ status: 'held', code: 'BARE_MODULE_SPECIFIER_UNSUPPORTED' })
    expect(fetcher).toHaveBeenCalledTimes(3)
  })
  it.each(['import(name)', 'import("./lazy.js")'])(
    'map이있는동적import는계산/사용불확실보류로남긴다:%s',
    async (code) => {
      const { result } = await run({
        '/index.html':
          '<html><head><script type="importmap">{"imports":{"react":"https://esm.sh/react"}}</script></head><body><script type="module">' +
          code +
          '</script></body></html>',
        '/lazy.js': 'export default 1',
      })
      expect(result.status).toBe('held')
    },
  )
  it('eventhandler의map사용도확인해의존성을삭제하지않는다', async () => {
    const { result } = await run({
      '/index.html':
        '<html><head><script type="importmap">{"imports":{"react":"https://esm.sh/react"}}</script></head><body><button onclick="import(&quot;react&quot;)">Test</button></body></html>',
    })
    expect(result).toMatchObject({ status: 'held', code: 'BARE_MODULE_SPECIFIER_UNSUPPORTED' })
  })
  it('동적script생성은map미사용으로추측하지않는다', async () => {
    const { result } = await run({
      '/index.html':
        '<html><head><script type="importmap">{"imports":{"react":"https://esm.sh/react"}}</script></head><body><script>document.createElement("script")</script></body></html>',
    })
    expect(result).toMatchObject({ status: 'held', code: 'DYNAMIC_SCRIPT_NOT_SUPPORTED' })
  })
  it('SVG namespace식별자는외부네트워크의존성으로오인하지않는다', async () => {
    const { result, fetcher } = await run({
      '/index.html':
        '<html><head><script type="importmap">{"imports":{"react":"https://esm.sh/react"}}</script></head><body><svg id="art"/><script>const circle=document.createElementNS("http://www.w3.org/2000/svg","circle");document.querySelector("#art").appendChild(circle)</script></body></html>',
    })
    expect(result.status).toBe('acquired')
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
})
