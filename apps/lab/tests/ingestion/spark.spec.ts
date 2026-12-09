// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  advanceSparkCheckpoint,
  buildSparkCandidates,
  parseSparkFeed,
  sparkZeroReason,
  type SparkCheckpoint,
} from '../../ingestion/spark.ts'

const pen = (id: string, title = 'Quiet shapes') =>
  `<h3><a href="https://codepen.io/example/pen/${id}">${title}</a></h3><p>A simple color study.</p><hr />`
const feed = (body: string, id = '600') =>
  `<rss><channel><item><title>Curated examples</title><link>https://codepen.io/spark/${id}</link><description><![CDATA[${body}]]></description></item></channel></rss>`
const ids = (body: string) =>
  buildSparkCandidates(parseSparkFeed(feed(body))).items.map((x) => x.externalId)

describe('Spark 발견 범위와 재확인', () => {
  it('motion 단어가 없어도 큐레이션 제목 Pen을 모두 보존하고 본문 참고 링크는 수집하지 않는다', () => {
    const issues = parseSparkFeed(
      feed(
        pen('AbCdEf', 'Router Bit Profiles') +
          pen('GhIjKl', 'Color board') +
          '<p>Reference <a href="https://codepen.io/example/pen/MnOpQr">old reference</a></p>' +
          '<h3><a href="https://example.com/advert">Sponsored article</a></h3><p>Animated class.</p>' +
          pen('AbCdEf', 'View code'),
      ),
    )
    expect(issues[0]?.pens.map((x) => x.title)).toEqual(['Router Bit Profiles', 'Color board'])
    expect(issues[0]?.pens[0]?.description).toBe('A simple color study.')
    const result = buildSparkCandidates(issues)
    expect(result).toMatchObject({
      issuesSeen: 1,
      previouslyCompletedIssues: 0,
      discoveredPens: 2,
      alreadyProcessedPens: 0,
      pendingPens: 2,
    })
    expect(result.items.every((item) => item.tags.every((tag) => !tag.confirmed))).toBe(true)
  })

  it('제목 앞에 광고 링크가 있어도 유효한 Pen을 발견하고 2.0 UUID는 그대로 정규화한다', () => {
    const uuid = '01a187ae-e212-756d-8f6c-a76c594987bf'
    const result = buildSparkCandidates(
      parseSparkFeed(
        feed(
          `<h3><a href="https://example.com/ad">Sponsor</a><a href = 'https://codepen.io/editor/cbolson/pen/${uuid}?default-tab=result'>Quiet shapes</a></h3>`,
        ),
      ),
    )
    expect(result.items).toHaveLength(1)
    expect(result.items[0]).toMatchObject({
      externalId: `spark:600:editor~cbolson:${uuid}`,
      source: {
        canonicalUrl: `https://codepen.io/editor/cbolson/pen/${uuid}`,
        title: 'Quiet shapes',
      },
    })
  })

  it('빈 제목도 결정적인 Pen 식별자로 보존하고 같은 호의 중복 링크는 하나로 집계한다', () => {
    const result = buildSparkCandidates(
      parseSparkFeed(feed(pen('AbCdEf', '') + pen('AbCdEf', 'Duplicate'))),
    )
    expect(result.items[0]?.source.title).toBe('CodePen AbCdEf')
    expect(result).toMatchObject({ discoveredPens: 1, alreadyProcessedPens: 0, pendingPens: 1 })
  })

  it('완료한 호에 추가된 external ID를 발견하고 실패하면 완료를 해제하며 성공 후 다시 완료한다', () => {
    const before = parseSparkFeed(feed(pen('AbCdEf')))
    const saved = buildSparkCandidates(before).items.map((x) => x.externalId)
    const previous = advanceSparkCheckpoint(before, undefined, saved)
    previous.completedIssueIds.push('599')
    previous.zeroReason = 'NO_NEW_ISSUES'
    const updated = parseSparkFeed(feed(pen('AbCdEf') + pen('GhIjKl')))
    const result = buildSparkCandidates(updated, previous)
    expect(result.issueIds).toEqual([])
    expect(result).toMatchObject({
      issuesSeen: 1,
      previouslyCompletedIssues: 1,
      discoveredPens: 2,
      alreadyProcessedPens: 1,
      pendingPens: 1,
    })
    expect(sparkZeroReason(result)).toBeUndefined()
    expect(result.items.map((x) => x.externalId)).toEqual(['spark:600:example:GhIjKl'])
    const failed = advanceSparkCheckpoint(updated, previous, [])
    expect(failed.completedIssueIds).toEqual(['599'])
    expect(failed.processedExternalIds).toEqual(saved)
    expect(failed.zeroReason).toBeUndefined()
    const retry = buildSparkCandidates(updated, failed)
    expect(retry.items).toEqual(result.items)
    const recovered = advanceSparkCheckpoint(
      updated,
      failed,
      retry.items.map((x) => x.externalId),
    )
    expect(new Set(recovered.completedIssueIds)).toEqual(new Set(['599', '600']))
    expect(buildSparkCandidates(updated, recovered)).toMatchObject({
      discoveredPens: 2,
      alreadyProcessedPens: 2,
      pendingPens: 0,
    })
    expect(sparkZeroReason(buildSparkCandidates(updated, recovered))).toBe('NO_UNSEEN_PENS')
    expect(previous.completedIssueIds).toEqual(['600', '599'])
  })

  it('partial 실패만 재시도하며 같은 Pen이 다른 호에 나오면 새 출처 external ID를 만든다', () => {
    const issues = [
      ...parseSparkFeed(feed(pen('AbCdEf') + pen('GhIjKl'))),
      ...parseSparkFeed(feed(pen('AbCdEf'), '599')),
    ]
    const first = buildSparkCandidates(issues)
    const partial = advanceSparkCheckpoint(issues, undefined, [
      first.items[0]!.externalId,
      first.items[2]!.externalId,
    ])
    expect(partial.completedIssueIds).toEqual(['599'])
    expect(buildSparkCandidates(issues, partial)).toMatchObject({
      issuesSeen: 2,
      previouslyCompletedIssues: 1,
      discoveredPens: 3,
      alreadyProcessedPens: 2,
      pendingPens: 1,
    })
    expect(buildSparkCandidates(issues, partial).items[0]?.externalId).toBe(
      'spark:600:example:GhIjKl',
    )
  })

  it('완료호 표시는 처리 완료 ID의 대용이 아니며 같은 호가 반복되어도 정확히 집계한다', () => {
    const issues = parseSparkFeed(feed(pen('AbCdEf')))
    const checkpoint: SparkCheckpoint = {
      category: 'CodePen/Spark',
      completedIssueIds: ['600'],
      processedExternalIds: [],
      lastIssueId: '600',
    }
    const result = buildSparkCandidates([...issues, ...issues], checkpoint)
    expect(result).toMatchObject({
      issuesSeen: 1,
      previouslyCompletedIssues: 1,
      discoveredPens: 1,
      alreadyProcessedPens: 0,
      pendingPens: 1,
    })
    expect(sparkZeroReason(result)).toBeUndefined()
    expect(advanceSparkCheckpoint(issues, checkpoint, []).completedIssueIds).toEqual([])
  })

  it('관찰하지 않은 오래된 완료 이력은 유지하고 현재 피드의 무관한 processed ID는 중복 수에 넣지 않는다', () => {
    const previous: SparkCheckpoint = {
      category: 'CodePen/Spark',
      completedIssueIds: ['400'],
      processedExternalIds: ids(pen('MnOpQr')),
      lastIssueId: '400',
    }
    const issues = parseSparkFeed(feed(pen('AbCdEf')))
    expect(buildSparkCandidates(issues, previous)).toMatchObject({
      issuesSeen: 1,
      previouslyCompletedIssues: 0,
      discoveredPens: 1,
      alreadyProcessedPens: 0,
      pendingPens: 1,
    })
    expect(advanceSparkCheckpoint(issues, previous, []).completedIssueIds).toEqual(['400'])
  })

  it.each([
    '',
    '<p>No curated cards</p>',
    '<h3><a href="https://example.com/advert">Article</a></h3>',
  ])('빈 호를 빈 성공이나 완료로 기록하지 않는다: %s', (body) => {
    expect(() => parseSparkFeed(feed(body))).toThrowError(
      expect.objectContaining({ code: 'SPARK_ISSUE_STRUCTURE_CHANGED' }),
    )
  })

  it('구조가 깨진 Pen 목록은 build와 checkpoint에서도 완료 처리하지 않는다', () => {
    const malformed = [{ id: '600', url: 'https://codepen.io/spark/600', title: 'Empty', pens: [] }]
    expect(() => buildSparkCandidates(malformed)).toThrowError(
      expect.objectContaining({ code: 'SPARK_ISSUE_STRUCTURE_CHANGED' }),
    )
    expect(() => advanceSparkCheckpoint(malformed, undefined, [])).toThrowError(
      expect.objectContaining({ code: 'SPARK_ISSUE_STRUCTURE_CHANGED' }),
    )
  })
})
