import { expect, it, vi } from 'vitest'
import { fetchArchiveFeed } from '../../ingestion/archive.ts'

const wait = async () => {}
const fixture = (
  status = 200,
  robots = 'User-agent: *',
  href = 'https://css-tricks.com/test-animation/',
) =>
  vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(robots))
    .mockResolvedValueOnce(
      new Response(`<rss><channel><item><link>${href}</link></item></channel></rss>`, {
        status,
        headers: { 'content-type': 'application/rss+xml; charset=UTF-8' },
      }),
    )

it('checks robots before reading one fixed archive URL without following redirects', async () => {
  const fetcher = fixture()
  expect(await fetchArchiveFeed(2, { fetcher, wait })).toHaveLength(1)
  expect(fetcher.mock.calls.map((row) => row[0])).toEqual([
    'https://css-tricks.com/robots.txt',
    'https://css-tricks.com/feed/?paged=2',
  ])
  expect(fetcher.mock.calls[1][1].redirect).toBe('manual')
})
it.each([1, 2.5, 31, NaN])('rejects page %s before network access', async (page) => {
  const fetcher = fixture()
  await expect(fetchArchiveFeed(page, { fetcher, wait })).rejects.toThrow('ARCHIVE_PAGE_INVALID')
  expect(fetcher).not.toHaveBeenCalled()
})
it('stops for robots and invalid article links', async () => {
  const fetcher = fixture(200, 'User-agent: *\nDisallow: /feed/')
  await expect(fetchArchiveFeed(2, { fetcher, wait })).rejects.toMatchObject({
    code: 'ROBOTS_DISALLOWED',
  })
  expect(fetcher).toHaveBeenCalledTimes(1)
  await expect(
    fetchArchiveFeed(2, { fetcher: fixture(200, undefined, 'https://other.example/'), wait }),
  ).rejects.toThrow('EDITORIAL_ARTICLE_URL_FORBIDDEN')
})
it.each([403, 429, 302])('stops on %s without retry', async (status) => {
  const fetcher = fixture(status)
  await expect(fetchArchiveFeed(2, { fetcher, wait })).rejects.toThrow(`HTTP ${status}`)
  expect(fetcher).toHaveBeenCalledTimes(2)
})
