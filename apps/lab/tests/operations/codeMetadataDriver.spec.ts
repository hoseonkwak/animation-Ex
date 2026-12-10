// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
const io = vi.hoisted(() => ({ write: vi.fn() }))
vi.mock('node:fs/promises', () => ({ mkdir: vi.fn(), writeFile: io.write }))
const argv = process.argv
const originalExit = process.exitCode
beforeEach(() => {
  vi.resetModules()
  io.write.mockClear()
  vi.stubEnv('INGESTION_API_URL', 'https://kwak-motion-lab-production.kwak-motion-lab.workers.dev')
  vi.stubEnv('INGESTION_KEY_ID', 'fixture-key')
  vi.stubEnv('INGESTION_HMAC_SECRET', 'fixture-secret-do-not-print')
  vi.spyOn(console, 'log').mockImplementation(() => {})
  process.argv = ['node', 'enrich-code-metadata.mjs', '--apply', '--limit', '3']
})
afterEach(() => {
  process.argv = argv
  process.exitCode = originalExit
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})
describe('코드 분류 운영 실행기의 한도·실패 보고', () => {
  it('서명 요청과 제한된 병렬 처리 뒤 성공·제목·미판정 수를 구분한다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: URL, init: RequestInit) => {
        expect(new Headers(init.headers).get('X-Ingestion-Signature')).toMatch(/^[a-f0-9]{64}$/)
        const data = url.pathname.endsWith('/queue')
          ? {
              items: [{ slug: 'one' }, { slug: 'two' }, { slug: 'three' }, { slug: 'over-limit' }],
              nextCursor: null,
              withoutInternalCode: 2,
            }
          : {
              changed: true,
              titleChanged: JSON.parse(String(init.body)).slug === 'one',
              section: JSON.parse(String(init.body)).slug === 'two' ? null : 'graphics',
              unresolvedReason:
                JSON.parse(String(init.body)).slug === 'two' ? 'INSUFFICIENT_CODE_STRUCTURE' : null,
            }
        return Response.json({ data })
      }),
    )
    await import('../../scripts/enrich-code-metadata.mjs')
    const report = JSON.parse(io.write.mock.calls.at(-1)![1])
    expect(report).toMatchObject({
      inspected: 3,
      changed: 3,
      titlesChanged: 1,
      unresolved: 1,
      withoutInternalCode: 2,
      failed: 0,
      sections: { graphics: 2 },
    })
    expect(JSON.stringify(report)).not.toContain('fixture-secret')
  })
  it('대기열 자체가 실패해도 실패 보고서를 남긴다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({ error: { code: 'INGESTION_PAUSED_LIMIT' } }, { status: 429 }),
      ),
    )
    await import('../../scripts/enrich-code-metadata.mjs')
    expect(JSON.parse(io.write.mock.calls.at(-1)![1])).toMatchObject({
      inspected: 0,
      failed: 1,
      failures: [{ code: 'INGESTION_PAUSED_LIMIT' }],
    })
    expect(process.exitCode).toBe(1)
  })
})
