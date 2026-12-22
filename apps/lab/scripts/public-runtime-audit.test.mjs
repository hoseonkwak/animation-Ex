import test from 'node:test'
import assert from 'node:assert/strict'
import { pickSample, scan, validBinding, validPolicy } from './public-runtime-audit.mjs'

const items = Array.from({ length: 24 }, (_, i) => ({ slug: 'example-' + i }))
test('cursor 순회와 총계 검증', async () => {
  const results = [
    { totalCount: 25 },
    { items, nextCursor: 'next' },
    { items: [{ slug: 'last' }], nextCursor: null },
  ]
  const rows = await scan(async () => results.shift())
  assert.equal(rows.length, 25)
  assert.equal(rows.at(-1).slug, 'last')
})
test('중복, 누락 및 잘못된 cursor를 통과시키지 않는다', async () => {
  for (const [page, reason] of [
    [{ items: [items[0], items[0]], nextCursor: null }, /DUPLICATE/],
    [{ items, nextCursor: null }, /CATALOG_CHANGED/],
    [{ items: items.slice(0, 1), nextCursor: 'token' }, /CURSOR_INVALID/],
  ]) {
    const results = [{ totalCount: 25 }, page]
    await assert.rejects(
      scan(async () => results.shift()),
      reason,
    )
  }
})
test('정렬 변경과 관계없이 표본 순환, 작은 목록도 중복 없음', () => {
  const first = pickSample(items, 0, 12),
    second = pickSample([...items].reverse(), 1, 12)
  assert.equal(new Set([...first, ...second]).size, 24)
  assert.equal(pickSample(items, 200).length, 24)
})
test('같은 버전의 내부 실행만 허용하고 완화된 sandbox를 거절한다', () => {
  const version = 'a'.repeat(20)
  const row = {
    slug: 'example',
    runtimeVerified: true,
    preview: { kind: 'internal', version, runtimeUrl: '/runtime/example/' + version + '/' },
  }
  assert.equal(validBinding(row, { version }), true)
  assert.equal(validBinding(row, { version: 'stale' }), false)
  assert.equal(validBinding({ ...row, runtimeVerified: false }, { version }), false)
  const policy = "default-src 'none'; frame-ancestors 'self'; sandbox allow-scripts"
  assert.equal(validPolicy(policy), true)
  assert.equal(validPolicy(policy + ' allow-same-origin'), false)
})
