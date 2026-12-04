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
    expect(runtime.basis).toBe('exact-packaged-sandbox-release')
    const release = proof('SELF_HOSTED_CATALOG_RELEASE.json')
    const provenance = proof('SELF_HOSTED_CATALOG_PROVENANCE.json')
    expect(slugs(provenance.items)).toEqual(slugs(acquired))
    for (const item of runtime.results) {
      const exact = release.items.find(
        (entry: { slug: string; version: string; artifactSha256: string }) =>
          entry.slug === item.slug &&
          entry.version === item.version &&
          entry.artifactSha256 === item.artifactSha256,
      )
      expect(exact, item.slug).toBeDefined()
      expect(item.runtimeStatus).toBe(exact.runtime)
      expect(item.comparisonStatus).toBe(exact.visual)
      expect(
        provenance.items.find((entry: { slug: string }) => entry.slug === item.slug).artifactSha256,
      ).toBe(item.artifactSha256)
    }
    // A retained pilot .slice(0, 24) would fail this assertion.
    expect(slugs(runtime.results)).toEqual(slugs(acquired))
    expect(runtime.acquired).toBe(acquired.length)
    expect(runtime.sourceCandidates).toBe(inventory.total)
    const triage = proof('SELF_HOSTED_CATALOG_REPAIR_TRIAGE.json')
    const ready = runtime.results.filter(
      (item: { runtimeStatus: string; comparisonStatus: string }) =>
        item.runtimeStatus === 'passed' && item.comparisonStatus === 'passed',
    )
    const readySlugs = new Set(slugs(ready))
    const remaining = inventory.items.filter((item: { slug: string }) => !readySlugs.has(item.slug))
    expect(slugs(triage.items)).toEqual(slugs(remaining))
    expect(new Set(slugs(triage.items)).size).toBe(triage.remaining)
    expect(triage.releaseReady + triage.remaining).toBe(inventory.total)
    expect(triage.expansionComplete).toBe(remaining.length === 0)
    for (const item of triage.items) {
      expect(item.causes.length, item.slug).toBeGreaterThan(0)
      if (item.acquisitionStatus === 'acquired') {
        expect(item.artifactSha256).toBe(
          runtime.results.find((result: { slug: string }) => result.slug === item.slug)
            .artifactSha256,
        )
      }
    }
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
