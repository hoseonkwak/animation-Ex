import { expect, it, vi } from 'vitest'
import { inspectForem } from '../../ingestion/forem.ts'

const pause = async () => {}
const robots = () => new Response('User-agent: *\nDisallow: /private')
const row = { id: 15, url: 'https://dev.to/artist/animation-abc' }
it('reports empty text instead of miscounting a whole blank feed as no links', async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(robots())
    .mockResolvedValueOnce(Response.json([row]))
    .mockResolvedValueOnce(Response.json({ ...row, title: 'Empty', body_html: '' }))
  await expect(inspectForem('cssanimation', 1, request, pause)).rejects.toThrow(
    'FOREM_ALL_BODIES_EMPTY',
  )
})
it('reads only discovered article IDs and deduplicates links without visiting Pens', async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(robots())
    .mockResolvedValueOnce(Response.json([row]))
    .mockResolvedValueOnce(
      Response.json({
        ...row,
        title: 'animation',
        body_html:
          '<a href="https://codepen.io/demo/pen/test">Effect</a><iframe src="https://codepen.io/demo/embed/test"></iframe>',
      }),
    )
  const result = await inspectForem('cssanimation', 2, request, pause)
  expect(result.uniquePens).toBe(1)
  expect(result.articles[0]?.pens[0]?.canonicalUrl).toBe('https://codepen.io/demo/pen/test')
  expect(request.mock.calls.map(([url]) => url)).toEqual([
    'https://dev.to/robots.txt',
    'https://dev.to/api/articles?tag=cssanimation&page=2&per_page=8',
    'https://dev.to/api/articles/15',
  ])
})
it.each([403, 429, 302])('stops on HTTP %i', async (status) => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(robots())
    .mockResolvedValueOnce(new Response(null, { status }))
  await expect(inspectForem('gsap', 1, request, pause)).rejects.toThrow('FOREM_HTTP_' + status)
  expect(request).toHaveBeenCalledTimes(2)
})
it('respects robots and rejects unlisted tags', async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response('User-agent: *\nDisallow: /api/'))
  await expect(inspectForem('test', 1, request, pause)).rejects.toThrow('FOREM_INVALID_SCOPE')
  await expect(inspectForem('codepen', 1, request, pause)).rejects.toThrow('ROBOTS_DISALLOWED')
  expect(request).toHaveBeenCalledTimes(1)
})
