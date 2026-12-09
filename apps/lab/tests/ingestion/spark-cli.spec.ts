// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendSignedJson, submitCandidateBatches } from '../../ingestion/client.ts'
import type { SparkCheckpoint } from '../../ingestion/spark.ts'

vi.mock('../../ingestion/client.ts', () => ({
  sendSignedJson: vi.fn(),
  submitCandidateBatches: vi.fn(),
}))
const originalArgv = [...process.argv]
const externalId = 'spark:600:example:AbCdEf'
const xml =
  '<rss><channel><item><title>Curated</title><link>https://codepen.io/spark/600</link><description><![CDATA[<h3><a href="https://codepen.io/example/pen/AbCdEf">Quiet shapes</a></h3><p>A color study.</p>]]></description></item></channel></rss>'
afterEach(() => {
  process.argv = [...originalArgv]
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

async function run(checkpoint: SparkCheckpoint, result: 'accepted' | 'duplicate' | 'failed') {
  vi.resetModules()
  process.argv = ['node', 'spark-cli.ts', '--live', '--remote-checkpoint']
  vi.stubEnv('INGESTION_API_URL', 'https://example.invalid')
  vi.stubEnv('INGESTION_KEY_ID', 'test-key')
  vi.stubEnv('INGESTION_HMAC_SECRET', 'test-secret')
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async (url: string) =>
        new Response(url.endsWith('robots.txt') ? 'User-agent: *\nAllow: /spark/feed/' : xml),
    ),
  )
  const batch = {
    accepted: result === 'accepted' ? 1 : 0,
    duplicates: result === 'duplicate' ? 1 : 0,
    failed: result === 'failed' ? 1 : 0,
    items: [{ externalId, result }],
  }
  vi.mocked(submitCandidateBatches).mockResolvedValue(batch)
  vi.mocked(sendSignedJson).mockImplementation(async (_base, endpoint) =>
    endpoint.endsWith('/checkpoint')
      ? { data: { checkpoint } }
      : endpoint.endsWith('/batches')
        ? { data: { accepted: 0, duplicates: 0, failed: 0, items: [] } }
        : { data: {} },
  )
  const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
  await import('../../ingestion/spark-cli.ts')
  const printed = JSON.parse(String(stdout.mock.calls.at(-1)?.[0]))
  const completion = vi
    .mocked(sendSignedJson)
    .mock.calls.find((call) => call[1].endsWith('/complete'))?.[2] as {
    checkpointAfter: SparkCheckpoint
  }
  return { printed, completion: completion.checkpointAfter }
}
const previous = (processedExternalIds: string[] = []): SparkCheckpoint => ({
  category: 'CodePen/Spark',
  completedIssueIds: ['600', '599'],
  processedExternalIds,
  lastIssueId: '600',
  zeroReason: 'NO_NEW_ISSUES',
})

describe('Spark CLI 실행 지표와 0건 사유', () => {
  it('완료호의 신규 Pen을 보내고 newIssues=0이어도 NO_NEW_ISSUES로 보고하지 않는다', async () => {
    const { printed, completion } = await run(previous(), 'accepted')
    expect(submitCandidateBatches).toHaveBeenCalledTimes(1)
    expect(printed).toMatchObject({
      issuesSeen: 1,
      previouslyCompletedIssues: 1,
      discoveredPens: 1,
      alreadyProcessedPens: 0,
      pendingPens: 1,
      newIssues: 0,
      accepted: 1,
    })
    expect(printed).not.toHaveProperty('motionPens')
    expect(completion.metrics).toMatchObject({
      issuesSeen: 1,
      previouslyCompletedIssues: 1,
      discoveredPens: 1,
      alreadyProcessedPens: 0,
      pendingPens: 1,
    })
    expect(completion.zeroReason).toBeUndefined()
  })
  it('실제 ID가 모두 처리된 경우만 NO_UNSEEN_PENS를 저장한다', async () => {
    const { printed, completion } = await run(previous([externalId]), 'accepted')
    expect(submitCandidateBatches).not.toHaveBeenCalled()
    expect(printed).toMatchObject({
      discoveredPens: 1,
      alreadyProcessedPens: 1,
      pendingPens: 0,
      accepted: 0,
    })
    expect(completion.zeroReason).toBe('NO_UNSEEN_PENS')
    expect(completion.completedIssueIds).toEqual(['600', '599'])
  })
  it('실패한 새 Pen은 완료호를 해제하고 processedExternalIds에 추가하지 않는다', async () => {
    const { printed, completion } = await run(previous(), 'failed')
    expect(printed).toMatchObject({ pendingPens: 1, accepted: 0, failed: 1 })
    expect(completion.completedIssueIds).toEqual(['599'])
    expect(completion.processedExternalIds).toEqual([])
    expect(completion.zeroReason).toBeUndefined()
  })
  it('새 발견 경로의 API 중복은 확인된 ALL_DUPLICATES로 구분한다', async () => {
    const { completion } = await run(previous(), 'duplicate')
    expect(completion.processedExternalIds).toEqual([externalId])
    expect(completion.zeroReason).toBe('ALL_DUPLICATES')
  })
})
