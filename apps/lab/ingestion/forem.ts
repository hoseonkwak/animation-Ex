import { parseEditorialArticle } from './editorial.ts'
import { robotsAllows } from './policy.ts'

const tags = ['cssanimation', 'gsap', 'codepen']
const pageSize = 8

// Read-only exploration. Only numeric IDs returned by the list are requested.
export async function inspectForem(
  tag = 'cssanimation',
  page = 1,
  fetcher = fetch,
  pause = () => new Promise<void>((resolve) => setTimeout(resolve, 2000 + Math.random() * 2000)),
) {
  if (!tags.includes(tag) || !Number.isSafeInteger(page) || page < 1 || page > 100)
    throw Error('FOREM_INVALID_SCOPE')
  let robots = ''
  async function get(path: string) {
    const policy = path === '/robots.txt'
    if (!policy) {
      if (!robotsAllows(robots, path)) throw Error('ROBOTS_DISALLOWED')
      await pause()
    }
    const response = await fetcher('https://dev.to' + path, {
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
      headers: {
        'user-agent': 'KwakMotionLab/0.1 (+manual-ingestion)',
        accept: policy ? 'text/plain' : 'application/vnd.forem.api-v1+json',
      },
    })
    if (response.status !== 200) throw Error('FOREM_HTTP_' + response.status + ' ' + path)
    const mime = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()
    if (
      policy
        ? mime !== 'text/plain'
        : mime !== 'application/json' && mime !== 'application/vnd.forem.api-v1+json'
    )
      throw Error('FOREM_INVALID_CONTENT_TYPE ' + path)
    return response.text()
  }
  robots = await get('/robots.txt')
  if (!/^user-agent\s*:/im.test(robots)) throw Error('FOREM_INVALID_ROBOTS')
  const rows = JSON.parse(await get(`/api/articles?tag=${tag}&page=${page}&per_page=${pageSize}`))
  if (!Array.isArray(rows) || rows.length > pageSize) throw Error('FOREM_INVALID_LIST')
  const articles = []
  const known = new Set<string>()
  for (const row of rows) {
    if (
      !Number.isSafeInteger(row?.id) ||
      row.id < 1 ||
      typeof row.url !== 'string' ||
      !/^https:\/\/dev\.to\/[\w-]+\/[\w-]+$/.test(row.url)
    )
      throw Error('FOREM_INVALID_ROW')
    const article = JSON.parse(await get('/api/articles/' + row.id))
    if (
      article?.id !== row.id ||
      article.url !== row.url ||
      typeof article.title !== 'string' ||
      typeof article.body_html !== 'string'
    )
      throw Error(`FOREM_INVALID_ARTICLE id=${row.id}`)
    const { pens } = parseEditorialArticle({
      url: row.url,
      title: article.title,
      body: article.body_html,
      fingerprint: '',
    })
    for (const pen of pens) known.add(pen.penKey)
    articles.push({
      id: row.id as number,
      url: row.url as string,
      title: article.title as string,
      pens,
      emptyBody: !article.body_html.trim(),
    })
  }
  const emptyBodies = articles.filter((a) => a.emptyBody).length
  if (emptyBodies && emptyBodies === articles.length) throw Error('FOREM_ALL_BODIES_EMPTY')
  return {
    emptyBodies,
    tag,
    page,
    examinedArticles: articles.length,
    uniquePens: known.size,
    zeroReason: known.size ? undefined : articles.length ? 'NO_PEN_LINKS' : 'NO_ARTICLES',
    articles,
  }
}
