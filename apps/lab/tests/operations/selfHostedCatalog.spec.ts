// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const proof = (name: string) =>
  JSON.parse(readFileSync(path.resolve('../../docs/evidence', name), 'utf8'))

describe('전체 자체 실행 전환의 누락·오집계 방지', () => {
  it('공개 전체 목록과 확보 결과가 정확히 대응하고 차단·미확보를 실행 성공으로 세지 않는다', () => {
    const inventory = proof('SELF_HOSTED_CATALOG_INVENTORY.json')
    const acquisition = proof('SELF_HOSTED_CATALOG_ACQUISITION.json')
    const runtime = proof('SELF_HOSTED_CATALOG_RUNTIME.json')
    const slugs = (items: Array<{ slug: string }>) => items.map((x) => x.slug).sort()
    expect(inventory.complete).toBe(true)
    expect(inventory.items).toHaveLength(inventory.total)
    expect(new Set(slugs(inventory.items)).size).toBe(inventory.total)
    expect(slugs(acquisition.items)).toEqual(slugs(inventory.items))
    expect(inventory.rawOriginKnown + inventory.legacyUnresolved).toBe(inventory.total)
    const acquired = acquisition.items.filter((x: { status: string }) => x.status === 'acquired')
    expect(runtime.complete).toBe(true)
    // A retained pilot .slice(0, 24) would fail this assertion.
    expect(slugs(runtime.results)).toEqual(slugs(acquired))
    expect(runtime.acquired).toBe(acquired.length)
    expect(runtime.sourceCandidates).toBe(inventory.total)
    if (acquired.length < inventory.total) expect(runtime.readyForExpansion).toBe(false)
    for (const state of ['failed', 'blocked', 'pending']) {
      const key = { failed: 'acquisitionFailures', blocked: 'sourceBlocked', pending: 'pending' }[
        state
      ]!
      expect(runtime[key]).toBe(
        acquisition.items.filter((x: { status: string }) => x.status === state).length,
      )
    }
  })
})
