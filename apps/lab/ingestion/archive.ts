import {
  fetchEditorialDocument,
  parseEditorialFeed,
  type EditorialFeedArticle,
} from './editorial.ts'
import { getEditorialSource } from './editorial-sources.ts'
import { CollectionStoppedError, robotsAllows } from './policy.ts'

/** CSS-Tricks의 일간 RSS와 분리한 과거 페이지 한 장만 읽는다. */
export async function fetchArchiveFeed(
  page: number,
  options: { fetcher?: typeof fetch; wait?: (ms: number) => Promise<void> } = {},
): Promise<EditorialFeedArticle[]> {
  if (!Number.isInteger(page) || page < 2 || page > 30) throw Error('ARCHIVE_PAGE_INVALID')
  const source = getEditorialSource('csstricks')
  const url = new URL(source.feedUrl)
  url.searchParams.set('paged', String(page))
  const robots = await fetchEditorialDocument(
    'csstricks',
    source.origin + '/robots.txt',
    'robots',
    new Set(),
    options,
  )
  if (!robotsAllows(robots, url.pathname + url.search))
    throw new CollectionStoppedError('ROBOTS_DISALLOWED', 'CSS-Tricks archive disallowed')
  const wait =
    options.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  await wait(1000)
  const response = await (options.fetcher ?? fetch)(url.href, {
    redirect: 'manual',
    headers: { 'user-agent': 'KwakMotionLab/0.1 (+https://github.com/hoseonkwak/animation-Ex)' },
    signal: AbortSignal.timeout(20000),
  })
  if (response.status === 403 || response.status === 429)
    throw new CollectionStoppedError(
      'SOURCE_RATE_LIMITED',
      `CSS-Tricks archive HTTP ${response.status}`,
    )
  if (response.status !== 200)
    throw new CollectionStoppedError(
      'SOURCE_UNAVAILABLE',
      `CSS-Tricks archive HTTP ${response.status}`,
    )
  if (
    !/^(?:application\/(?:rss\+)?xml|text\/xml)(?:;|$)/i.test(
      response.headers.get('content-type') ?? '',
    )
  )
    throw Error('ARCHIVE_CONTENT_TYPE_INVALID')
  const xml = await response.text()
  if (xml.length > 8 * 1024 * 1024) throw Error('ARCHIVE_TOO_LARGE')
  const feed = await parseEditorialFeed(xml, 'csstricks')
  if (!feed.length) throw Error('ARCHIVE_FEED_EMPTY')
  return feed
}
