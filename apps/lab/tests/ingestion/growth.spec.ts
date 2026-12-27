import { describe, expect, it } from 'vitest'
import {
  advanceEditorialCheckpoint,
  buildEditorialCandidates,
  parseEditorialArticle,
  parseEditorialFeed,
  priorityWindow,
} from '../../ingestion/editorial.ts'
import { assertAllowedEditorialArticleUrl } from '../../ingestion/editorial-sources.ts'
const atom = (url = 'https://css-irl.info/gallery/') =>
  `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Gallery reveal</title><link href="${url}"/><content type="html">&lt;a href=&quot;https://codepen.io/example/pen/AbCdEfg&quot;&gt;this demo&lt;/a&gt;</content></entry></feed>`
describe('신규 전체 본문 피드', () => {
  it('CSS In Real Life Atom 본문을 복원하고 의미 없는 앵커에 글 제목을 사용한다', async () => {
    const [article] = await parseEditorialFeed(atom(), 'cssirl')
    expect(parseEditorialArticle(article!).pens[0]).toMatchObject({
      penId: 'AbCdEfg',
      title: 'Gallery reveal',
    })
    await expect(parseEditorialFeed(atom().replace('</entry>', ''), 'cssirl')).rejects.toThrow()
    await expect(
      parseEditorialFeed(atom('https://css-irl.info.evil.test/sample/'), 'cssirl'),
    ).rejects.toThrow()
  })
  it('Smashing과 Bram.us는 해당 매체 날짜 형식의 글만 허용한다', () => {
    expect(() =>
      assertAllowedEditorialArticleUrl('smashing', 'https://smashingmagazine.com/2026/12/demo/'),
    ).not.toThrow()
    expect(() =>
      assertAllowedEditorialArticleUrl('smashing', 'https://smashingmagazine.com/2026/12/09/demo/'),
    ).toThrow()
    expect(() =>
      assertAllowedEditorialArticleUrl('bramus', 'https://www.bram.us/2026/12/demo/'),
    ).toThrow()
  })
  it('부족 영역이 앞서고, 저장되지 않은 후보와 한도 밖 후보는 다음 실행에 남는다', async () => {
    const [article] = await parseEditorialFeed(atom('https://css-irl.info/css/'), 'cssirl')
    const html = Array.from(
      { length: 27 },
      (_, i) =>
        `<a href="https://codepen.io/example/pen/AbCdE${10 + i}">${i === 14 ? 'Hero transition' : 'Text pulse'}</a>`,
    ).join('')
    const articles = [parseEditorialArticle(article!, html)]
    const { items } = await buildEditorialCandidates('cssirl', articles)
    expect(items).toHaveLength(27)
    const { selected, deferred } = priorityWindow(items)
    expect(deferred).toBe(7)
    expect(selected[0]?.source.title).toBe('Hero transition')
    expect(selected[0]?.tags.every((t) => !t.confirmed)).toBe(true)
    const next = await advanceEditorialCheckpoint(
      'cssirl',
      articles,
      articles,
      undefined,
      selected.slice(0, 19).map((a) => a.externalId),
      new Date().toISOString(),
    )
    const retry = await buildEditorialCandidates('cssirl', articles, next)
    expect(retry.items).toHaveLength(8)
    expect(retry.items).toContainEqual(selected[19])
  })
})
