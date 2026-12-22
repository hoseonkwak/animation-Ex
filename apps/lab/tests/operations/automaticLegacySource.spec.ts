// @vitest-environment node
import { afterEach, describe, it, expect, vi } from 'vitest'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import {
  resolveAutomaticProfileForValidation,
  resolveAutomaticProfileForProof,
  automaticProfileProofBinding,
} from '../../scripts/automatic-interaction-profile-registry.mjs'
import { assertObservations } from '../../scripts/automatic-interaction-profiles-v3.mjs'
import {
  parseAutomaticLegacyDocument,
  normalizeAutomaticLegacyReference,
  automaticLegacyUrl,
  legacyPlatformNode,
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
  it('CodePen 경고가 원본 프레임을 잘라내면 비교를 중단하고 작성자 영역의 같은 클래스는 오인하지 않는다', () => {
    const warning = '<div class="banner referer-warning">CodePen</div>'
    const restricted = wrapper().replace('<iframe', warning + '<iframe')
    expect(() =>
      normalizeAutomaticLegacyReference(Buffer.from(source), Buffer.from(restricted), canonical),
    ).toThrow('SNAPSHOT_LEGACY_REFERER_REQUIRED')
    expect(
      parseAutomaticLegacyDocument(wrapper(source.replace('<body>', '<body>' + warning)), canonical)
        .referenceRestricted,
    ).toBe(false)
  })
  it('감시 스크립트는 호출이 없는 검토 원문 두 개에만 제거를 허용한다', async () => {
    const src =
      'https://cpwebassets.codepen.io/assets/common/stopExecutionOnTimeout-f07739098a39bd4e74ddd974652dac904146f33fdc1ecab356e8c809a05faccb.js'
    const node = { tagName: 'script', attrs: [{ name: 'src', value: src }] }
    for (const hash of [
      '777e0d5f128a7fcfc7e2093b664fd0b6fe8f27f8693c8dbd69fbe5dd8e126d59',
      '7aff884ec4fd0738bd9a5dbd90515295630bdccf7ecbc94cdb5a5c8910d46891',
    ]) {
      expect(legacyPlatformNode(node, hash)?.kind).toBe('legacy-platform-unused-watchdog')
      expect(
        legacyPlatformNode(
          { ...node, attrs: [...node.attrs, { name: 'onload', value: 'x' }] },
          hash,
        ),
      ).toBeNull()
    }
    expect(legacyPlatformNode(node, 'a'.repeat(64))).toBeNull()
    const html = source.replace(
      '</head>',
      `<script src="${src}"></script><script>window.CP.shouldStopExecution(0)</script></head>`,
    )
    expect((await acquire(wrapper(html))).result).toMatchObject({
      status: 'held',
      code: 'EXTERNAL_RESOURCE_NOT_BUNDLED',
    })
  })
  it('두 색상 강조의 원문과 실제 범위를 검증하고 정책 또는 색상이 바뀌면 중단한다', () => {
    const artifact = {
      slug: 'pen-01m9g8r63h99thj283s59135f2',
      canonicalUrl: 'https://codepen.io/anon/pen/QwKPxZN',
      sourceSignature: '191c8e518742c678175b20c9b41bea2810096a1e648a2a991d1b03a84f64e840',
    }
    const resolution = resolveAutomaticProfileForValidation(artifact)
    expect(resolution?.status).toBe('available')
    const binding = automaticProfileProofBinding(resolution)
    expect(
      resolveAutomaticProfileForProof(artifact, { ...binding, policyId: undefined })?.status,
    ).toBe('held')
    expect(
      resolveAutomaticProfileForValidation({ ...artifact, sourceSignature: '0'.repeat(64) })
        ?.status,
    ).toBe('held')
    const row = {
      slug: artifact.slug,
      policyId: 'D087-native-static-v3',
      displayKind: 'static',
      sentence: 'CSS is awesome and highlights are cool',
      visible: true,
      groups: [
        {
          name: 'hl-blue',
          words: ['CSS', 'highlights'],
          visible: true,
          color: 'oklch(0.92 0.18 240)',
          background: 'oklch(0.3 0.1 240)',
          decoration: 'none',
        },
        {
          name: 'hl-amber',
          words: ['awesome', 'cool'],
          visible: true,
          color: 'oklch(0.92 0.18 80)',
          background: 'oklch(0.3 0.1 80)',
          decoration: 'none',
        },
      ],
    }
    expect(assertObservations(binding.id, [row])).toBe(true)
    expect(() => assertObservations(binding.id, [{ ...row, visible: false }])).toThrow(
      'HIGHLIGHT_LAYOUT',
    )
    const [blue, amber] = row.groups
    expect(() =>
      assertObservations(binding.id, [
        { ...row, groups: [blue, { ...amber, background: blue!.background }] },
      ]),
    ).toThrow('HIGHLIGHT_COLORS')
    expect(() =>
      assertObservations(binding.id, [
        { ...row, groups: [blue, { ...amber, words: ['awesome'] }] },
      ]),
    ).toThrow('HIGHLIGHT_RANGES')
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
