import { normalizeCodePenUrl } from './normalize.ts'
import { CollectionStoppedError } from './policy.ts'
import { suggestTags } from './tags.ts'
import {
  assertAllowedEditorialArticleUrl,
  getEditorialSource,
  type EditorialSourceId,
} from './editorial-sources.ts'
import type { IngestionCandidate, ExtractedPen } from './types.ts'
export interface EditorialFeedArticle {
  url: string
  title: string
  body: string
  fingerprint: string
}
export interface EditorialArticle extends EditorialFeedArticle {
  pens: ExtractedPen[]
}
export interface EditorialArticleState {
  url: string
  fingerprint: string
  lastCheckedAt: string
  externalIds: string[]
}
export interface EditorialCheckpoint {
  archivePage?: number
  devScan?: { tagIndex: number; pages: number[] }
  metrics?: {
    deferred?: number
    priorityCount?: number
    articlesSeen: number
    uniquePens: number
    discoveredPens: number
    alreadyProcessedPens: number
    pendingPens: number
  }
  category: string
  sourceId: EditorialSourceId
  processedExternalIds: string[]
  articleStates: EditorialArticleState[]
  cursor: number
  zeroReason?: string
  failedArticles?: Array<{ url: string; code: string }>
}
export function nextArchivePage(
  page: number,
  feed: EditorialFeedArticle[],
  checkpoint: EditorialCheckpoint,
) {
  const completed = new Map(checkpoint.articleStates.map((s) => [s.url, s.fingerprint]))
  return feed.length && feed.every((a) => completed.get(a.url) === a.fingerprint)
    ? page === 30
      ? 2
      : page + 1
    : page
}
const devTags = ['cssanimation', 'codepen', 'gsap'] as const
export function devScanPlan(checkpoint?: EditorialCheckpoint) {
  const { tagIndex, pages } = checkpoint?.devScan ?? { tagIndex: 0, pages: devTags.map(() => 1) }
  if (
    !Number.isSafeInteger(tagIndex) ||
    !devTags[tagIndex] ||
    !Array.isArray(pages) ||
    pages.length !== devTags.length ||
    pages.some((p) => !Number.isSafeInteger(p) || p < 1 || p > 30)
  )
    throw Error('DEV_SCAN_CHECKPOINT_INVALID')
  const page = pages[tagIndex]!
  return {
    tag: devTags[tagIndex]!,
    page,
    next(examined: number, failed: number) {
      const updated = [...pages]
      if (!failed) updated[tagIndex] = examined < 8 || page === 30 ? 1 : page + 1
      return { tagIndex: (tagIndex + 1) % devTags.length, pages: updated }
    },
  }
}
export async function editorialHash(value: string): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
function decode(value: string): string {
  return value.replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[0-9a-f]+);/gi, (m) => {
    const k = m.slice(1, -1).toLowerCase(),
      table: Record<string, string> = {
        amp: '&',
        quot: '"',
        apos: "'",
        lt: '<',
        gt: '>',
        nbsp: ' ',
      }
    if (k in table) return table[k]!
    const n = k.startsWith('#x') ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10)
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
  })
}
function text(value: string): string {
  return decode(
    value
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]*>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim()
}
function xmlValue(value: string, tag: string): string {
  const v =
    value.match(new RegExp('<' + tag + '\\b[^>]*>([\\s\\S]*?)<\\/' + tag + '>', 'i'))?.[1] ?? ''
  return decode(v.trim().replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1'))
}
export async function parseEditorialFeed(
  xml: string,
  id: EditorialSourceId,
): Promise<EditorialFeedArticle[]> {
  if (id === 'cssirl') {
    if (
      !/<feed\s+xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/.test(xml) ||
      !/<\/feed>\s*$/.test(xml) ||
      /<!DOCTYPE|<!ENTITY/i.test(xml)
    )
      throw Error('EDITORIAL_FEED_STRUCTURE_CHANGED')
    const rows = new Map<string, EditorialFeedArticle>()
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    if (!entries.length || entries.length !== xml.match(/<entry\b/g)?.length)
      throw Error('EDITORIAL_FEED_STRUCTURE_CHANGED')
    for (const match of entries) {
      const entry = match[1]!
      const href = entry.match(/<link\s+href="([^"]+)"\s*\/>/)?.[1]
      const title = text(xmlValue(entry, 'title')),
        body = xmlValue(entry, 'content')
      if (!href || !title || !body || !entry.includes('<content type="html">'))
        throw Error('EDITORIAL_FEED_STRUCTURE_CHANGED')
      const url = assertAllowedEditorialArticleUrl(id, href).href
      rows.set(url, {
        url,
        title,
        body,
        fingerprint: await editorialHash(JSON.stringify([title, body])),
      })
    }
    return [...rows.values()]
  }
  if (
    !/<rss\b/i.test(xml) ||
    !/<channel\b/i.test(xml) ||
    !/<\/channel>/i.test(xml) ||
    /<!DOCTYPE|<!ENTITY/i.test(xml)
  )
    throw Error('EDITORIAL_FEED_STRUCTURE_CHANGED')
  const rows = new Map<string, EditorialFeedArticle>()
  for (const match of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const b = match[1]!,
      url = assertAllowedEditorialArticleUrl(id, xmlValue(b, 'link')).href,
      title = text(xmlValue(b, 'title')) || 'Editorial example',
      body = xmlValue(b, 'content:encoded') || xmlValue(b, 'description')
    rows.set(url, {
      url,
      title,
      body,
      fingerprint: await editorialHash(JSON.stringify([title, body, xmlValue(b, 'pubDate')])),
    })
  }
  if (
    (xml.match(/<item\b/gi) || []).length !==
    [...xml.matchAll(/<item\b[^>]*>[\s\S]*?<\/item>/gi)].length
  )
    throw Error('EDITORIAL_FEED_STRUCTURE_CHANGED')
  return [...rows.values()]
}
// Priority decides only what to inspect first. It never confirms a section or permits publication.
export function priorityWindow(items: IngestionCandidate[]) {
  function score(item: IngestionCandidate) {
    const hint = item.source.title + ' ' + item.discoveredVia.url
    if (
      /\b(hero|homepage|landing[- ]page|dashboard|admin[- ]panel|data[- ]visuali[sz]ation)\b/i.test(
        hint,
      )
    )
      return 3
    if (/\b(modals?|dialogs?|lightbox|popovers?|gallery|galleries|photo[- ]grid)\b/i.test(hint))
      return 2
    if (/\b(backgrounds?|cards?|loaders?|loading|carousels?|sliders?)\b/i.test(hint)) return 1
    return 0
  }
  const limit = items[0]?.discoveredVia.category === 'Editorial/cssirl' ? 20 : 10
  const motion = (item: IngestionCandidate) =>
    Number(
      /animat|transition|scroll|hover|keyframe|reveal|spring|motion|gsap|drag|bounce|rotate|transform/i.test(
        item.source.title + ' ' + item.discoveredVia.url,
      ),
    )
  const ordered = [...items].sort((a, b) => score(b) - score(a) || motion(b) - motion(a))
  const selected: IngestionCandidate[] = []
  const seen = new Set<string>()
  // Avoid one roundup occupying the entire deployment window.
  while (selected.length < limit) {
    const articles = new Set<string>()
    for (const item of ordered) {
      if (seen.has(item.source.canonicalUrl) || articles.has(item.discoveredVia.url)) continue
      seen.add(item.source.canonicalUrl)
      articles.add(item.discoveredVia.url)
      selected.push(item)
      if (selected.length === limit) break
    }
    if (!articles.size) break
  }
  return {
    selected,
    priorityCount: selected.filter((x) => score(x) > 0).length,
    deferred: items.length - selected.length,
  }
}
export function parseEditorialArticle(
  article: EditorialFeedArticle,
  html = article.body,
): EditorialArticle {
  const pens = new Map<string, ExtractedPen>()
  for (const m of html.matchAll(/<([a-z][a-z0-9:-]*)\b([^>]*)>/gi)) {
    const attrs = m[2] ?? '',
      titleAttr = attrs.match(/(?:^|\s)title\s*=\s*["']([^"']*)["']/i)?.[1]
    for (const a of attrs.matchAll(
      /(?:^|\s)(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    )) {
      let raw = decode(a[1] ?? a[2] ?? a[3] ?? '')
      if (raw.startsWith('//')) raw = 'https:' + raw
      try {
        const u = new URL(raw)
        u.pathname = u.pathname.replace(/\/(?:full|details)\//, '/pen/')
        const pen = normalizeCodePenUrl(u.href),
          tail = html.slice((m.index ?? 0) + m[0].length),
          anchor = m[1]?.toLowerCase() === 'a' ? text(tail.split(/<\/a\s*>/i)[0] ?? '') : ''
        const title =
          text(titleAttr ?? '') ||
          (!/^(?:codepen|see the pen|edit on codepen|view pen|(?:this |the |codepen )?(?:demo|example)|here|click here)$/i.test(
            anchor,
          )
            ? anchor
            : '') ||
          article.title
        if (pens.has(pen.penKey) && pens.get(pen.penKey)!.title !== article.title) continue
        pens.set(pen.penKey, {
          ...pen,
          title: (title || article.title).slice(0, 200),
          creatorName: pen.creatorSlug.split('/').at(-1) ?? pen.creatorSlug,
        })
      } catch {
        continue
      }
    }
  }
  // An anonymous embed and the author's link can refer to one Pen in the same article.
  for (const pen of pens.values()) {
    if (!['anon', 'editor/anon'].includes(pen.creatorSlug))
      pens.delete((pen.creatorSlug.startsWith('editor/') ? 'editor/anon/' : 'anon/') + pen.penId)
  }
  return { ...article, pens: [...pens.values()] }
}
export function validateEditorialCheckpoint(
  id: EditorialSourceId,
  checkpoint?: EditorialCheckpoint,
): void {
  if (
    checkpoint &&
    (checkpoint.sourceId !== id ||
      checkpoint.category !== getEditorialSource(id).category ||
      !Array.isArray(checkpoint.processedExternalIds) ||
      !Array.isArray(checkpoint.articleStates) ||
      !Number.isSafeInteger(checkpoint.cursor) ||
      checkpoint.cursor < 0)
  )
    throw Error('EDITORIAL_CHECKPOINT_MISMATCH')
}
export function selectEditorialArticles(
  id: EditorialSourceId,
  articles: EditorialFeedArticle[],
  checkpoint: EditorialCheckpoint | undefined,
  now: string,
): EditorialFeedArticle[] {
  validateEditorialCheckpoint(id, checkpoint)
  if (getEditorialSource(id).fullContent) return articles
  const time = Date.parse(now)
  if (!Number.isFinite(time)) throw Error('EDITORIAL_TIME_INVALID')
  const states = new Map(checkpoint?.articleStates.map((s) => [s.url, s])),
    cursor = (checkpoint?.cursor ?? 0) % Math.max(1, articles.length)
  return articles
    .map((a, i) => ({ a, i, s: states.get(a.url) }))
    .filter(
      ({ a, s }) =>
        !s ||
        s.fingerprint !== a.fingerprint ||
        !Number.isFinite(Date.parse(s.lastCheckedAt)) ||
        time - Date.parse(s.lastCheckedAt) >= 7 * 86400000,
    )
    .sort(
      (a, b) =>
        Number(!!a.s) - Number(!!b.s) ||
        ((a.i - cursor + articles.length) % articles.length) -
          ((b.i - cursor + articles.length) % articles.length),
    )
    .slice(0, 8)
    .map((r) => r.a)
}
export async function editorialExternalId(
  id: EditorialSourceId,
  articleUrl: string,
  pen: ExtractedPen,
): Promise<string> {
  return `editorial:${id}:${(await editorialHash(articleUrl)).slice(0, 16)}:${pen.creatorSlug.replaceAll('/', '~')}:${pen.penId}`
}
export async function buildEditorialCandidates(
  id: EditorialSourceId,
  articles: EditorialArticle[],
  checkpoint?: EditorialCheckpoint,
): Promise<{ items: IngestionCandidate[]; discoveredPens: number; uniquePens: number }> {
  validateEditorialCheckpoint(id, checkpoint)
  const processed = new Set(checkpoint?.processedExternalIds ?? []),
    items = new Map<string, IngestionCandidate>()
  let discoveredPens = 0
  for (const article of articles) {
    assertAllowedEditorialArticleUrl(id, article.url)
    discoveredPens += article.pens.length
    for (const pen of article.pens) {
      const externalId = await editorialExternalId(id, article.url, pen)
      if (processed.has(externalId)) continue
      items.set(externalId, {
        externalId,
        discoveredVia: {
          key: 'editorial',
          url: article.url,
          category: getEditorialSource(id).category,
        },
        source: {
          type: 'codepen',
          url: pen.canonicalUrl,
          canonicalUrl: pen.canonicalUrl,
          creatorName: pen.creatorName,
          creatorSlug: pen.creatorSlug,
          title: pen.title || article.title,
        },
        suggestedTitleKo: pen.title || article.title,
        tags: suggestTags(getEditorialSource(id).category, pen.title + ' ' + article.title).map(
          (t) => ({ ...t, source: 'inferred', confirmed: false }),
        ),
      })
    }
  }
  return {
    items: [...items.values()],
    discoveredPens,
    uniquePens: new Set(articles.flatMap((a) => a.pens.map((p) => p.penKey))).size,
  }
}
export async function advanceEditorialCheckpoint(
  id: EditorialSourceId,
  feed: EditorialFeedArticle[],
  successful: EditorialArticle[],
  previous: EditorialCheckpoint | undefined,
  savedIds: string[],
  now: string,
): Promise<EditorialCheckpoint> {
  validateEditorialCheckpoint(id, previous)
  const known = new Set<string>()
  for (const a of successful)
    for (const p of a.pens) known.add(await editorialExternalId(id, a.url, p))
  const processed = new Set([
      ...(previous?.processedExternalIds ?? []),
      ...savedIds.filter((s) => known.has(s)),
    ]),
    states = new Map(previous?.articleStates.map((s) => [s.url, s]))
  let cursor = previous?.cursor ?? 0
  for (const a of successful) {
    const ids = await Promise.all(a.pens.map((p) => editorialExternalId(id, a.url, p)))
    if (ids.every((s) => processed.has(s))) {
      states.set(a.url, {
        url: a.url,
        fingerprint: a.fingerprint,
        lastCheckedAt: now,
        externalIds: ids,
      })
      cursor = feed.length ? (feed.findIndex((f) => f.url === a.url) + 1) % feed.length : 0
    }
  }
  return {
    category: getEditorialSource(id).category,
    sourceId: id,
    processedExternalIds: [...processed],
    articleStates: [...states.values()],
    cursor,
  }
}
export async function fetchEditorialDocument(
  id: EditorialSourceId,
  input: string,
  purpose: 'feed' | 'robots' | 'article',
  discoveredUrls: ReadonlySet<string>,
  options: { fetcher?: typeof fetch; wait?: (ms: number) => Promise<void> } = {},
): Promise<string> {
  const source = getEditorialSource(id),
    url =
      purpose === 'feed'
        ? new URL(source.feedUrl)
        : purpose === 'robots'
          ? new URL('/robots.txt', source.origin)
          : assertAllowedEditorialArticleUrl(id, input, discoveredUrls)
  if (url.href !== input) throw Error('EDITORIAL_REQUEST_URL_FORBIDDEN')
  const wait = options.wait ?? ((ms) => new Promise((r) => setTimeout(r, ms))),
    fetcher = options.fetcher ?? fetch
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetcher(url.href, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'user-agent': 'KwakMotionLab/0.1 (+https://github.com/hoseonkwak/animation-Ex)',
          accept:
            purpose === 'feed'
              ? 'application/rss+xml, application/atom+xml, application/xml, text/xml'
              : purpose === 'robots'
                ? 'text/plain, */*;q=0.1'
                : 'text/html, application/xhtml+xml',
        },
        signal: AbortSignal.timeout(20000),
      })
      if (r.status === 403 || r.status === 429)
        throw new CollectionStoppedError('SOURCE_RATE_LIMITED', `${id} HTTP ${r.status}`)
      if (r.status >= 500 && r.status <= 599 && attempt < 2) {
        await r.body?.cancel()
        await wait(attempt === 0 ? 5000 : 20000)
        continue
      }
      if (r.status !== 200)
        throw new CollectionStoppedError('SOURCE_UNAVAILABLE', `${id} ${purpose} HTTP ${r.status}`)
      const type = r.headers.get('content-type') ?? ''
      if (
        (purpose === 'article' && !/text\/html|application\/xhtml\+xml/i.test(type)) ||
        (purpose === 'feed' &&
          !/^(?:application\/(?:rss\+xml|atom\+xml|xml)|text\/(?:xml|rss\+xml))$/i.test(
            type.split(';')[0]!.trim(),
          ))
      ) {
        const mediaType = type.split(';')[0]!.trim().toLowerCase()
        const safeType = /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(mediaType)
          ? mediaType.slice(0, 100)
          : mediaType
            ? 'invalid'
            : 'missing'
        throw new CollectionStoppedError(
          'ARTICLE_STRUCTURE_CHANGED',
          `Unexpected editorial content-type: ${purpose} ${safeType} (HTTP ${r.status})`,
        )
      }
      const result = await r.text()
      if (result.length > 8 * 1024 * 1024)
        throw new CollectionStoppedError(
          'ARTICLE_STRUCTURE_CHANGED',
          'Editorial response too large',
        )
      return result
    } catch (e) {
      const error = e as Error
      if ((error.name === 'TimeoutError' || error.name === 'AbortError') && attempt < 2) {
        await wait(attempt === 0 ? 5000 : 20000)
        continue
      }
      throw e
    }
  }
  throw Error('EDITORIAL_REQUEST_FAILED')
}
