export type EditorialSourceId =
  'codepenblog' | 'csstricks' | 'codrops' | 'devto' | 'cssirl' | 'bramus' | 'smashing'
export interface EditorialSource {
  id: EditorialSourceId
  origin: string
  feedUrl: string
  category: `Editorial/${EditorialSourceId}`
  automationDisabledReason?: string
  fullContent: boolean
}
export const EDITORIAL_SOURCES: readonly EditorialSource[] = [
  {
    id: 'cssirl',
    origin: 'https://css-irl.info',
    feedUrl: 'https://css-irl.info/rss.xml',
    category: 'Editorial/cssirl',
    fullContent: true,
  },
  {
    id: 'bramus',
    origin: 'https://www.bram.us',
    feedUrl: 'https://www.bram.us/feed/',
    category: 'Editorial/bramus',
    fullContent: true,
  },
  {
    id: 'smashing',
    origin: 'https://www.smashingmagazine.com',
    feedUrl: 'https://www.smashingmagazine.com/feed/',
    category: 'Editorial/smashing',
    fullContent: true,
  },
  {
    id: 'devto',
    origin: 'https://dev.to',
    feedUrl: 'https://dev.to/api/articles',
    category: 'Editorial/devto',
    fullContent: true,
  },
  {
    id: 'codepenblog',
    origin: 'https://blog.codepen.io',
    feedUrl: 'https://blog.codepen.io/feed/',
    category: 'Editorial/codepenblog',
    fullContent: true,
  },
  {
    id: 'csstricks',
    origin: 'https://css-tricks.com',
    feedUrl: 'https://css-tricks.com/feed/',
    category: 'Editorial/csstricks',
    fullContent: false,
  },
  {
    id: 'codrops',
    origin: 'https://tympanus.net',
    feedUrl: 'https://tympanus.net/codrops/feed/',
    category: 'Editorial/codrops',
    automationDisabledReason: 'SOURCE_RATE_LIMITED_2026_12_09',
    fullContent: false,
  },
]
export function getEditorialSource(id: string): EditorialSource {
  const source = EDITORIAL_SOURCES.find((s) => s.id === id)
  if (!source) throw Error('EDITORIAL_SOURCE_INVALID')
  return source
}
export function assertAllowedEditorialArticleUrl(
  id: string,
  raw: string,
  discoveredUrls?: ReadonlySet<string>,
): URL {
  const source = getEditorialSource(id)
  if (/[\\\s]|%(?:2e|2f|5c)|\/\.{1,2}(?:\/|$)/i.test(raw))
    throw Error('EDITORIAL_ARTICLE_URL_FORBIDDEN')
  const url = new URL(raw)
  if (
    (url.origin !== source.origin &&
      !(id === 'smashing' && url.origin === 'https://smashingmagazine.com')) ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash ||
    url.protocol !== 'https:'
  )
    throw Error('EDITORIAL_ARTICLE_URL_FORBIDDEN')
  const allowed =
    id === 'cssirl'
      ? /^\/[a-z0-9-]+\/$/i.test(url.pathname)
      : id === 'bramus'
        ? /^\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9-]+\/$/i.test(url.pathname)
        : id === 'smashing'
          ? /^\/\d{4}\/\d{2}\/[a-z0-9-]+\/$/i.test(url.pathname)
          : source.id === 'devto'
            ? /^\/[\w-]+\/[\w-]+$/.test(url.pathname) && !url.pathname.startsWith('/api/')
            : source.id === 'codrops'
              ? /^\/codrops\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9-]+\/$/i.test(url.pathname)
              : source.id === 'csstricks'
                ? /^\/(?:newsletter\/[a-z0-9-]+|almanac\/(?:[a-z0-9-]+\/){1,3}[a-z0-9-]+|[a-z0-9-]+)\/$/i.test(
                    url.pathname,
                  )
                : /^\/(?:\d{4}\/\d{2}\/\d{2}\/)?[a-z0-9-]+\/$/i.test(url.pathname)
  if (
    !allowed ||
    /^\/(?:feed|wp-admin|wp-json|category|tag|author|page|comments|search|assets|uploads)(?:\/|$)/i.test(
      url.pathname,
    ) ||
    /\.[a-z0-9]+\/$/i.test(url.pathname) ||
    (discoveredUrls && !discoveredUrls.has(url.href))
  )
    throw Error('EDITORIAL_ARTICLE_URL_FORBIDDEN')
  return url
}
