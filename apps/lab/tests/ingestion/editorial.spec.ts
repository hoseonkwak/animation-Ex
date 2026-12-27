// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, vi } from 'vitest'
import {
  EDITORIAL_SOURCES,
  getEditorialSource,
  assertAllowedEditorialArticleUrl,
} from '../../ingestion/editorial-sources.ts'
import {
  parseEditorialFeed,
  devScanPlan,
  nextArchivePage,
  parseEditorialArticle,
  buildEditorialCandidates,
  advanceEditorialCheckpoint,
  selectEditorialArticles,
  fetchEditorialDocument,
  type EditorialFeedArticle,
} from '../../ingestion/editorial.ts'
const now = '2026-12-09T00:00:00.000Z'
async function fixture() {
  return parseEditorialFeed(
    await readFile(fileURLToPath(new URL('../../fixtures/editorial.xml', import.meta.url)), 'utf8'),
    'codepenblog',
  )
}
describe('Editorial RSS 발견과 기사별 checkpoint', () => {
  it('동일 글에서 anon 임베드와 동일 ID 작성자 링크가 있으면 기명 출처만 사용한다', async () => {
    const article = (await fixture())[0]!
    const html =
      '<iframe src="https://codepen.io/anon/embed/wBGOYEq"></iframe><a href="https://codepen.io/web-dot-dev/pen/wBGOYEq">Scroll</a>'
    expect(parseEditorialArticle(article, html).pens.map((p) => p.penKey)).toEqual([
      'web-dot-dev/wBGOYEq',
    ])
  })
  it('DEV 태그마다 독립적으로 진행하고 등록 실패 페이지를 유지한다', async () => {
    const cp = await advanceEditorialCheckpoint('devto', [], [], undefined, [], now)
    const first = devScanPlan(cp)
    expect([first.tag, first.page]).toEqual(['cssanimation', 1])
    cp.devScan = first.next(8, 0)
    expect(devScanPlan(cp).tag).toBe('codepen')
    cp.devScan = devScanPlan(cp).next(8, 1)
    cp.devScan = devScanPlan(cp).next(2, 0)
    expect(cp.devScan.pages).toEqual([2, 1, 1])
    expect(devScanPlan(cp).page).toBe(2)
    cp.devScan.pages[0] = 31
    expect(() => devScanPlan(cp)).toThrow('DEV_SCAN_CHECKPOINT_INVALID')
  })
  it('과거 RSS는 모든 기사 처리가 끝나야 다음 페이지로 간다', async () => {
    const feed = await fixture()
    const done = feed.map((a) => ({ ...a, pens: [] }))
    const partial = await advanceEditorialCheckpoint(
      'codepenblog',
      feed,
      done.slice(0, 1),
      undefined,
      [],
      now,
    )
    expect(nextArchivePage(2, feed, partial)).toBe(2)
    const complete = await advanceEditorialCheckpoint('codepenblog', feed, done, partial, [], now)
    expect(nextArchivePage(2, feed, complete)).toBe(3)
    expect(nextArchivePage(30, feed, complete)).toBe(2)
  })
  it('h3 밖 모든 href/src·legacy·UUID를 보존하며 원문/asset 요청 없이 중복을 제거한다', async () => {
    const f = await fixture(),
      a = f.map((x) => parseEditorialArticle(x)),
      r = await buildEditorialCandidates('codepenblog', a)
    expect(r.items).toHaveLength(2)
    expect(r.items[0]?.source.title).toBe('Card hover')
    expect(r.items[1]?.source.canonicalUrl).toBe(
      'https://codepen.io/editor/bob/pen/01a1c140-a4a7-7fca-ae92-d4701b39bc67',
    )
    for (const i of r.items) {
      expect(i.discoveredVia).toMatchObject({
        key: 'editorial',
        category: 'Editorial/codepenblog',
        url: f[0]?.url,
      })
      expect(i.externalId).toMatch(/^editorial:codepenblog:[a-f0-9]{16}:/)
      expect(i.tags.every((t) => t.source === 'inferred' && !t.confirmed)).toBe(true)
    }
  })
  it('부분저장 뒤 실패 Pen만 복구하고 기사완료 후 수정글의 추가 Pen도 다시 찾는다', async () => {
    const feed = await fixture(),
      articles = feed.map((a) => parseEditorialArticle(a)),
      first = await buildEditorialCandidates('codepenblog', articles),
      partial = await advanceEditorialCheckpoint(
        'codepenblog',
        feed,
        articles,
        undefined,
        [first.items[0]!.externalId],
        now,
      )
    expect(partial.articleStates.some((s) => s.url === feed[0]!.url)).toBe(false)
    expect((await buildEditorialCandidates('codepenblog', articles, partial)).items).toHaveLength(1)
    const completed = await advanceEditorialCheckpoint(
      'codepenblog',
      feed,
      articles,
      partial,
      first.items.map((i) => i.externalId),
      now,
    )
    expect(completed.articleStates).toHaveLength(2)
    const changed = {
        ...feed[0]!,
        body:
          feed[0]!.body +
          '<p><a href="https://codepen.io/new-author/details/XyZ678">New static shape</a></p>',
        fingerprint: 'changed',
      },
      next = await buildEditorialCandidates(
        'codepenblog',
        [parseEditorialArticle(changed)],
        completed,
      )
    expect(next.items).toHaveLength(1)
    expect(next.items[0]!.source.creatorName).toBe('new-author')
    expect(selectEditorialArticles('codepenblog', [changed], completed, now)).toHaveLength(1)
  })
  it('빈 호는 적법한 0건이며 잘못된 RSS/외부기사/XXE는 실패한다', async () => {
    expect(
      await parseEditorialFeed('<rss><channel><title>Empty</title></channel></rss>', 'codepenblog'),
    ).toEqual([])
    await expect(parseEditorialFeed('<html>blocked</html>', 'codepenblog')).rejects.toThrow(
      'STRUCTURE',
    )
    await expect(
      parseEditorialFeed(
        '<!DOCTYPE rss [<!ENTITY evil SYSTEM "file:///secret">]><rss><channel/></rss>',
        'codepenblog',
      ),
    ).rejects.toThrow('STRUCTURE')
    await expect(
      parseEditorialFeed(
        '<rss><channel><item><link>https://evil.test/post/</link></item></channel></rss>',
        'codepenblog',
      ),
    ).rejects.toThrow('FORBIDDEN')
  })
  it('excerpt는 신규/수정/7일 재확인과 회전으로 최대8개, 실패기사는 완료하지 않는다', async () => {
    const feed: EditorialFeedArticle[] = Array.from({ length: 11 }, (_, i) => ({
      url: `https://css-tricks.com/sample-${i}/`,
      title: 'sample',
      body: 'excerpt',
      fingerprint: String(i),
    }))
    const one = selectEditorialArticles('csstricks', feed, undefined, now)
    expect(one).toHaveLength(8)
    const cp = await advanceEditorialCheckpoint(
      'csstricks',
      feed,
      one.slice(0, 7).map((a) => parseEditorialArticle(a, '')),
      undefined,
      [],
      now,
    )
    expect(cp.articleStates).toHaveLength(7)
    expect(selectEditorialArticles('csstricks', feed, cp, now).map((a) => a.url)).toContain(
      one[7]!.url,
    )
    const all = await advanceEditorialCheckpoint(
      'csstricks',
      feed,
      feed.map((a) => parseEditorialArticle(a, '')),
      cp,
      [],
      now,
    )
    expect(selectEditorialArticles('csstricks', feed, all, now)).toHaveLength(0)
    expect(selectEditorialArticles('csstricks', feed, all, '2026-12-16T00:00:00Z')).toHaveLength(8)
    expect(() => selectEditorialArticles('codrops', feed, all, now)).toThrow('CHECKPOINT')
  })
  it('고정 origin·기사경로·RSS에 실린 URL만 허용하고 SSRF/파일/credentials/query/경로탈출을 거절한다', () => {
    expect(EDITORIAL_SOURCES.map((s) => s.id)).toContain('devto')
    expect(
      assertAllowedEditorialArticleUrl('devto', 'https://dev.to/alice/loader-123').pathname,
    ).toBe('/alice/loader-123')
    expect(() => assertAllowedEditorialArticleUrl('devto', 'https://dev.to/api/articles')).toThrow()
    expect(() =>
      assertAllowedEditorialArticleUrl('devto', 'https://dev.to.evil.test/alice/loader-123'),
    ).toThrow()
    expect(
      assertAllowedEditorialArticleUrl('csstricks', 'https://css-tricks.com/newsletter/sample/')
        .pathname,
    ).toBe('/newsletter/sample/')
    expect(
      assertAllowedEditorialArticleUrl(
        'csstricks',
        'https://css-tricks.com/almanac/functions/t/translate3d/',
      ).pathname,
    ).toBe('/almanac/functions/t/translate3d/')
    const ok = 'https://css-tricks.com/sample/'
    expect(assertAllowedEditorialArticleUrl('csstricks', ok, new Set([ok])).href).toBe(ok)
    for (const bad of [
      'https://127.0.0.1/sample/',
      'https://css-tricks.com.evil.test/sample/',
      'https://u:p@css-tricks.com/sample/',
      'https://css-tricks.com:444/sample/',
      'https://css-tricks.com/feed/',
      'https://css-tricks.com/a/../sample/',
      'https://css-tricks.com/%2e%2e/sample/',
      'https://css-tricks.com/sample.zip/',
      'https://css-tricks.com/sample/?asset=1',
    ])
      expect(() => assertAllowedEditorialArticleUrl('csstricks', bad)).toThrow()
    expect(() => assertAllowedEditorialArticleUrl('csstricks', ok, new Set())).toThrow('FORBIDDEN')
  })
  it('GET/manual redirect만 사용하고403/429/redirect는 재시도하지 않으며5xx만5초20초 재시도한다', async () => {
    const url = 'https://css-tricks.com/sample/',
      seen = new Set([url])
    for (const status of [403, 429, 302]) {
      const fetcher = vi.fn<typeof fetch>(async () => new Response('', { status })),
        wait = vi.fn(async () => {})
      await expect(
        fetchEditorialDocument('csstricks', url, 'article', seen, { fetcher, wait }),
      ).rejects.toThrow()
      expect(fetcher).toHaveBeenCalledTimes(1)
      expect(wait).not.toHaveBeenCalled()
      expect(fetcher.mock.calls[0]?.[1]).toMatchObject({ method: 'GET', redirect: 'manual' })
    }
    const requests: RequestInit[] = [],
      waits: number[] = []
    let n = 0
    const fetcher: typeof fetch = async (_input, init) => {
      requests.push(init!)
      return ++n < 3
        ? new Response('', { status: 503 })
        : new Response('<article>ok</article>', { headers: { 'content-type': 'text/html' } })
    }
    expect(
      await fetchEditorialDocument('csstricks', url, 'article', seen, {
        fetcher,
        wait: async (ms) => {
          waits.push(ms)
        },
      }),
    ).toContain('ok')
    expect(waits).toEqual([5000, 20000])
    expect(requests.every((r) => r.method === 'GET' && r.redirect === 'manual')).toBe(true)
    const never = vi.fn(async () => new Response(''))
    await expect(
      fetchEditorialDocument('csstricks', url, 'article', new Set(), { fetcher: never }),
    ).rejects.toThrow('FORBIDDEN')
    expect(never).not.toHaveBeenCalled()
  })
})

describe('Editorial 전송 실패 경계', () => {
  it('415는 요청 단계만 남기고 재시도하거나 본문을 노출하지 않는다', async () => {
    const source = getEditorialSource('csstricks')
    const fetcher = vi.fn<typeof fetch>(async (_, init) => {
      expect(new Headers(init?.headers).get('accept')).toContain('text/plain')
      return new Response('private', { status: 415 })
    })
    await expect(
      fetchEditorialDocument('csstricks', source.origin + '/robots.txt', 'robots', new Set(), {
        fetcher,
      }),
    ).rejects.toMatchObject({ code: 'SOURCE_UNAVAILABLE', message: 'csstricks robots HTTP 415' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it('피드는 XML 형식을 협상하고 HTML 매개변수에 포함된 xml은 거절한다', async () => {
    const feed = getEditorialSource('csstricks').feedUrl
    const fetcher = vi.fn<typeof fetch>(async (_, init) => {
      expect(new Headers(init?.headers).get('accept')).toContain('application/rss+xml')
      return new Response('<html/>', { headers: { 'content-type': 'text/html;hint=xml' } })
    })
    await expect(
      fetchEditorialDocument('csstricks', feed, 'feed', new Set(), { fetcher }),
    ).rejects.toMatchObject({ code: 'ARTICLE_STRUCTURE_CHANGED' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it('예상 밖 MIME은 재시도 없이 중단하고 목적·정규화 MIME만 진단한다', async () => {
    const feed = getEditorialSource('csstricks').feedUrl
    const fetcher = vi.fn<typeof fetch>(
      async () =>
        new Response('private body', {
          headers: { 'content-type': 'text/html; private-token=do-not-log' },
        }),
    )
    const wait = vi.fn(async () => {})
    await expect(
      fetchEditorialDocument('csstricks', feed, 'feed', new Set(), { fetcher, wait }),
    ).rejects.toMatchObject({
      code: 'ARTICLE_STRUCTURE_CHANGED',
      message: 'Unexpected editorial content-type: feed text/html (HTTP 200)',
    })
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(wait).not.toHaveBeenCalled()
  })

  it('timeout만 최대 두 번 재시도하고 일반 네트워크 오류는 즉시 실패한다', async () => {
    const url = 'https://css-tricks.com/sample/',
      seen = new Set([url]),
      wait = vi.fn(async () => {}),
      timeout = vi.fn<typeof fetch>(async () => {
        throw new DOMException('timed out', 'TimeoutError')
      })
    await expect(
      fetchEditorialDocument('csstricks', url, 'article', seen, { fetcher: timeout, wait }),
    ).rejects.toThrow('timed out')
    expect(timeout).toHaveBeenCalledTimes(3)
    expect(wait.mock.calls.map((c) => c[0])).toEqual([5000, 20000])
    const disconnected = vi.fn<typeof fetch>(async () => {
      throw new TypeError('offline')
    })
    await expect(
      fetchEditorialDocument('csstricks', url, 'article', seen, { fetcher: disconnected, wait }),
    ).rejects.toThrow('offline')
    expect(disconnected).toHaveBeenCalledTimes(1)
  })
})

describe('중지된 editorial 출처의 CLI 네트워크 차단', () => {
  it('Codrops live/preflight는 인증/원격조회보다 먼저 중단하고 fixture는 허용한다', () => {
    const cli = fileURLToPath(new URL('../../ingestion/editorial-cli.ts', import.meta.url)),
      preload =
        'data:text/javascript,' +
        encodeURIComponent(
          'globalThis.fetch=async()=>{process.stderr.write("UNEXPECTED_FETCH\\n");throw Error("NETWORK_FORBIDDEN")};',
        ),
      env = {
        ...process.env,
        INGESTION_API_URL: 'https://ingestion.invalid',
        INGESTION_KEY_ID: 'fixture',
        INGESTION_HMAC_SECRET: 'fixture',
      }
    for (const mode of ['--live', '--preflight-live']) {
      const child = spawnSync(
        process.execPath,
        ['--import', preload, cli, '--source', 'codrops', mode, '--remote-checkpoint'],
        { env, encoding: 'utf8', timeout: 10000 },
      )
      expect(child.status).toBe(1)
      expect(child.stderr).toContain('SOURCE_AUTOMATION_DISABLED')
      expect(child.stderr).toContain('SOURCE_RATE_LIMITED_2026_12_09')
      expect(child.stderr).not.toContain('UNEXPECTED_FETCH')
    }
    const fixture = spawnSync(
      process.execPath,
      ['--import', preload, cli, '--source', 'codrops', '--fixture'],
      { env, encoding: 'utf8', timeout: 10000 },
    )
    expect(fixture.status).toBe(0)
    expect(fixture.stdout).toContain('Editorial fixture passed')
    expect(fixture.stderr).not.toContain('UNEXPECTED_FETCH')
  })
})
