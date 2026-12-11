// @vitest-environment node
import { afterEach, describe, it, expect, vi } from 'vitest'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import {
  parseAutomaticLegacyDocument,
  normalizeAutomaticLegacyReference,
  automaticLegacyUrl,
} from '../../scripts/automatic-legacy-source.mjs'
import {
  acquireAutomaticSnapshot,
  applyAutomaticSourceEdits,
} from '../../scripts/automatic-snapshot-acquisition.mjs'
const canonical = 'https://codepen.io/anon/pen/AbCdEf',
  real = 'https://codepen.io/author/pen/AbCdEf',
  source = `<!doctype html><html><head><link rel="canonical" href="${real}"><script src="https://cpwebassets.codepen.io/assets/packs/js/runtime-${'a'.repeat(20)}.js"></script><style>body{margin:0}.box{width:80px;height:80px;background:red;animation:move 1s infinite alternate}@keyframes move{to{transform:translateX(50px)}}</style></head><body><div class="box"></div></body></html>`,
  wrapper = (html = source) =>
    `<!doctype html><html><head></head><body style="margin:0"><iframe class="result-iframe" srcdoc="${html.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}" style="width:100vw;height:100vh;border:0"></iframe></body></html>`,
  target = {
    slug: 'legacy-fixture',
    candidateId: 'legacy-candidate',
    candidateVersion: 2,
    canonicalUrl: canonical,
    creatorName: 'anon',
    licenseCode: 'MIT',
  },
  dirs: string[] = []
afterEach(async () => {
  for (const d of dirs.splice(0)) {
    if (path.dirname(d) !== path.resolve(tmpdir()) || !path.basename(d).startsWith('kwak-legacy-'))
      throw Error('UNSAFE_CLEANUP')
    await rm(d, { recursive: true, force: true })
  }
})
async function acquire(body = wrapper(), status = 200, blockedOrigins = new Set<string>()) {
  const directory = await mkdtemp(path.join(tmpdir(), 'kwak-legacy-'))
  dirs.push(directory)
  const fetcher = vi.fn(
    async () => new Response(body, { status, headers: { 'content-type': 'text/html' } }),
  )
  return {
    directory,
    fetcher,
    result: await acquireAutomaticSnapshot(target, { directory, fetcher, blockedOrigins }),
  }
}
describe('구형 공개 srcdoc 자동 확보', () => {
  it('anon에서 실제 작성자를 보존하고 원문/변환 SHA를 분리하여 포장한다', async () => {
    const { result, fetcher } = await acquire()
    expect(result.status).toBe('acquired')
    if (result.status !== 'acquired') return
    expect(fetcher.mock.calls).toHaveLength(1)
    const a = result.artifact,
      p = a.provenance
    expect(a.canonicalUrl).toBe(canonical)
    expect(p.creatorName).toBe('author')
    expect(p.legacySourceIdentity.resolvedCanonicalUrl).toBe(real)
    expect(await readFile(path.join(p.sourceDirectory, 'files/index.html'), 'utf8')).toBe(source)
    expect(await readFile(path.join(p.sourceDirectory, 'legacy-wrapper.html'), 'utf8')).toBe(
      wrapper(),
    )
    const original = p.sourceFiles[0],
      edit = p.fileTransforms[0]
    expect(original.sha256).toBe(createHash('sha256').update(source).digest('hex'))
    expect(await readFile(path.join(a.directory, 'index.html'), 'utf8')).toBe(
      applyAutomaticSourceEdits(source, edit.edits),
    )
    expect(
      edit.edits.some((e: { reason: string }) => e.reason === 'legacy-platform-node-remove'),
    ).toBe(true)
    expect(await readFile(path.join(a.directory, 'LICENSE.txt'), 'utf8')).toContain(
      'Copyright author',
    )
    expect(a.origins).toEqual([])
  })
  it.each([
    source.replace('AbCdEf', 'XyZaBc'),
    source.replace(real, 'https://codepen.io/author/pen/' + '01a187ae-e212-756d-8f6c-a76c594987bf'),
  ])('다른 Pen ID나 추측 UUID를 채택하지 않는다', async (html) => {
    const { result, fetcher } = await acquire(wrapper(html))
    expect(result).toMatchObject({ status: 'held', code: 'LEGACY_IDENTITY_MISMATCH' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it('작성자가 명시된 입력에서 다른 작성자의 코드로 바꾸지 않는다', () => {
    expect(() =>
      parseAutomaticLegacyDocument(wrapper(), 'https://codepen.io/other/pen/AbCdEf'),
    ).toThrow('LEGACY_IDENTITY_MISMATCH')
  })
  it('중복 iframe이나 로그인 안내를 코드로 저장하지 않는다', async () => {
    expect((await acquire(wrapper() + '<iframe srcdoc="x"></iframe>')).result).toMatchObject({
      code: 'LEGACY_RESULT_FRAME_MISSING',
    })
    expect((await acquire('<html><body>Sign in</body></html>')).result).toMatchObject({
      code: 'LEGACY_RESULT_FRAME_MISSING',
    })
  })
  it('플랫폼 기본 script만 있는 빈 예제는 원본 코드 확보로 세지 않는다', async () => {
    const empty = `<html><head><link rel="canonical" href="${real}"><script>window.console=window.console||function(){}</script></head><body></body></html>`
    expect((await acquire(wrapper(empty))).result).toMatchObject({
      code: 'LEGACY_AUTHOR_CODE_EMPTY',
    })
  })
  it.each([403, 429])('접근 차단 %s 뒤 같은 origin을 다시 요청하지 않는다', async (status) => {
    const blocked = new Set<string>()
    expect((await acquire('blocked', status, blocked)).result).toMatchObject({
      code: 'SOURCE_ACCESS_BLOCKED',
    })
    const again = await acquire(wrapper(), 200, blocked)
    expect(again.result).toMatchObject({ code: 'SOURCE_ORIGIN_BLOCKED' })
    expect(again.fetcher).not.toHaveBeenCalled()
  })
  it('코드 확보 뒤 외부 의존성에서 멈춘 경우 확보와 포장 실패를 구분한다', async () => {
    const { result } = await acquire(
      wrapper(
        source.replace(
          '</head>',
          '<link rel="stylesheet" href="https://other.example/a.css"></head>',
        ),
      ),
    )
    expect(result).toMatchObject({
      status: 'held',
      code: 'EXTERNAL_RESOURCE_NOT_BUNDLED',
      sourceAcquired: { kind: 'legacy-compiled-source' },
      diagnostic: { phase: 'packaging' },
    })
  })
  it('원본 비교는 wrapper가 아니라 srcdoc의 정확한 저작 바이트를 대조한다', () => {
    const n = normalizeAutomaticLegacyReference(
      Buffer.from(source),
      Buffer.from(wrapper()),
      canonical,
    )
    expect(n.exactAuthorBytes).toBe(true)
    expect(() =>
      normalizeAutomaticLegacyReference(
        Buffer.from(source),
        Buffer.from(wrapper(source.replace('background:red', 'background:blue'))),
        canonical,
      ),
    ).toThrow('SNAPSHOT_REFERENCE_BYTES_CHANGED')
    expect(automaticLegacyUrl(canonical)).toBe(
      'https://cdpn.io/anon/fullpage/AbCdEf?anon=true&view=',
    )
  })
})
