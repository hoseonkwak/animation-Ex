// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest'
import { catalogMetrics, invalidateCatalog } from '../../server/catalogMetrics'
import worker from '../../server/index'
import { createMigratedDatabase } from './database'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('최초 집계 뒤에는 목록을 다시 읽지 않고, 비공개와 같은 트랜잭션에서 무효화한다', async () => {
  const { sqlite, d1 } = createMigratedDatabase()
  try {
    const spy = vi.spyOn(d1, 'prepare')
    const before = await catalogMetrics(d1)
    const total = (m: typeof before) => m.categories.reduce((sum, x) => sum + x.count, 0)
    expect(total(before)).toBeGreaterThan(1)
    spy.mockClear()
    expect(await catalogMetrics(d1)).toEqual(before)
    expect(spy.mock.calls).toHaveLength(1)
    expect(spy.mock.calls[0]?.[0]).not.toMatch(/animation_entries|entry_tags|codepen_refs/)
    await d1.batch([
      d1.prepare(
        "UPDATE animation_entries SET status='unpublished',published_at=NULL WHERE id=(SELECT id FROM animation_entries WHERE status='published' LIMIT 1)",
      ),
      invalidateCatalog(d1),
    ])
    expect(total(await catalogMetrics(d1))).toBe(total(before) - 1)
    sqlite.exec(
      "UPDATE daily_metrics SET metric_date='2001-01-01' WHERE metric_key='catalog-v1'; UPDATE animation_entries SET status='unpublished',published_at=NULL",
    )
    const empty = await catalogMetrics(d1)
    expect(empty).toEqual({ categories: [], sections: [] })
    spy.mockClear()
    expect(await catalogMetrics(d1)).toEqual(empty)
    expect(spy.mock.calls).toHaveLength(1)
  } finally {
    sqlite.close()
  }
})

it('같은 시각에 발생한 집계 요청은 하나의 완성된 결과만 사용한다', async () => {
  const { sqlite, d1 } = createMigratedDatabase()
  try {
    const [first, second] = await Promise.all([catalogMetrics(d1), catalogMetrics(d1)])
    expect(first).toEqual(second)
    expect(first.sections.length).toBeGreaterThan(0)
    expect(
      sqlite.prepare("SELECT count(*) n FROM daily_metrics WHERE metric_key='catalog-v1'").get()?.n,
    ).toBe(first.sections.length + first.categories.length + 1)
  } finally {
    sqlite.close()
  }
})

it('공개 허브 데이터만 캐시하고 requestId는 매번 새로 만든다', async () => {
  const { sqlite, d1 } = createMigratedDatabase()
  try {
    let stored: Response | undefined
    const cache = {
      match: vi.fn(async () => stored?.clone()),
      put: vi.fn(async (_req: Request, res: Response) => {
        stored = res
      }),
    }
    vi.stubGlobal('caches', { open: async () => cache })
    const get = async (suffix: string) => {
      const response = await worker.fetch(
        new Request('https://example.test/api/v1/discovery' + suffix),
        { DB: d1, APP_ENVIRONMENT: 'production' },
        {} as ExecutionContext,
      )
      expect(response.status).toBe(200)
      expect(response.headers.get('x-discovery-cache')).toBe(suffix === '?limit=1' ? 'HIT' : 'MISS')
      return (await response.json()) as { data: unknown; meta: { requestId: string } }
    }
    const a = await get('')
    const spy = vi.spyOn(d1, 'prepare')
    const b = await get('?limit=1')
    expect(b.data).toEqual(a.data)
    expect(b.meta.requestId).not.toBe(a.meta.requestId)
    expect(cache.put).toHaveBeenCalledOnce()
    expect(spy).not.toHaveBeenCalled()
    stored?.headers.set('x-stored-at', String(Date.now() - 61000))
    const expired = await get('?refresh')
    expect(expired.data).toEqual(a.data)
    expect(cache.put).toHaveBeenCalledTimes(2)
    expect(spy).toHaveBeenCalled()
  } finally {
    sqlite.close()
  }
})
