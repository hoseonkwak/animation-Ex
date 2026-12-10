import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AUTOMATIC_INTERACTION_PROFILES,
  resolveAutomaticInteractionProfile,
  assertAutomaticInteractionObservations,
} from './automatic-interaction-profiles.mjs'
const hover = AUTOMATIC_INTERACTION_PROFILES.find((p) => p.id === 'hover-three-movers')
test('source-bound profile rejects any changed source identity', () => {
  assert.equal(resolveAutomaticInteractionProfile(hover).status, 'available')
  for (const field of ['canonicalUrl', 'sourceSignature'])
    assert.equal(
      resolveAutomaticInteractionProfile({ ...hover, [field]: 'different' }).code,
      'INTERACTION_PROFILE_SOURCE_CHANGED',
    )
  assert.equal(resolveAutomaticInteractionProfile({ ...hover, slug: 'unknown' }), null)
})
test('static and default placeholder have no automatic interaction approval', () => {
  for (const p of AUTOMATIC_INTERACTION_PROFILES.filter(
    (p) => !['interaction', 'static'].includes(p.mode),
  ))
    assert.equal(resolveAutomaticInteractionProfile(p).status, 'held')
})
const rect = (x) => ({ x, right: x + 60, containerX: 0, containerRight: 260, text: '🤘' })
const movers = () =>
  Array.from({ length: 3 }, () => ({ before: rect(4), after: rect(194), restored: rect(4) }))
test('all three movers must travel, stay inside and return', () => {
  assert.equal(assertAutomaticInteractionObservations('hover-three-movers', movers()), true)
  for (const mutation of [
    (rows) => rows.pop(),
    (rows) => (rows[1].after = rect(4)),
    (rows) => (rows[2].restored = rect(194)),
    (rows) => (rows[0].after = rect(300)),
    (rows) => (rows[0].after.text = 'other'),
  ]) {
    const rows = movers()
    mutation(rows)
    assert.throws(() => assertAutomaticInteractionObservations('hover-three-movers', rows))
  }
})
test('number form requires actual output including negative, clearing and restoration', () => {
  const rows = [
    { a: '7', b: '5', output: '12' },
    { a: '-3', b: '5', output: '2' },
    { a: '-3', b: '', output: '-3' },
    { a: '0', b: '0', output: '0' },
  ]
  assert.equal(assertAutomaticInteractionObservations('number-sum', rows), true)
  assert.throws(() =>
    assertAutomaticInteractionObservations(
      'number-sum',
      rows.map((r) => ({ ...r, output: '0' })),
    ),
  )
  assert.throws(() => assertAutomaticInteractionObservations('number-sum', rows.slice(0, 2)))
})
test('scroll must change star geometry and restore, not just scroll position', () => {
  const stars = (top) =>
    Array.from({ length: 12 }, () => ({ top, width: 3, height: 3, visible: true }))
  const row = {
    before: { y: 0, stars: stars(10) },
    after: { y: 500, stars: stars(50) },
    restored: { y: 0, stars: stars(10) },
  }
  assert.equal(assertAutomaticInteractionObservations('scroll-stars', [row]), true)
  assert.throws(() =>
    assertAutomaticInteractionObservations('scroll-stars', [
      { ...row, after: { y: 500, stars: stars(10) } },
    ]),
  )
  assert.throws(() =>
    assertAutomaticInteractionObservations('scroll-stars', [
      { ...row, restored: { y: 0, stars: stars(40) } },
    ]),
  )
  assert.throws(() =>
    assertAutomaticInteractionObservations('scroll-stars', [
      { ...row, before: { y: 0, stars: stars(10).map((s) => ({ ...s, width: 0, height: 0 })) } },
    ]),
  )
  assert.throws(() => assertAutomaticInteractionObservations('unsupported', []))
})

test('static profiles retain separate display kind and source binding', () => {
  const statics = AUTOMATIC_INTERACTION_PROFILES.filter((p) => p.mode === 'static')
  assert.equal(statics.length, 8)
  for (const p of statics) assert.equal(resolveAutomaticInteractionProfile(p).status, 'available')
  assert.equal(
    assertAutomaticInteractionObservations('static-css', [{ semanticPassed: true }]),
    true,
  )
  assert.throws(() =>
    assertAutomaticInteractionObservations('static-css', [{ semanticPassed: false }]),
  )
  assert.throws(() => assertAutomaticInteractionObservations('static-css', []))
})

test('shadow reference target requires label focus and native editing round trip', () => {
  assert.equal(
    assertAutomaticInteractionObservations('shadow-reference-target', [
      { labelFocus: 'real-input', typed: 'Motion Lab', cleared: '' },
    ]),
    true,
  )
  for (const row of [
    { labelFocus: null, typed: 'Motion Lab', cleared: '' },
    { labelFocus: 'real-input', typed: '', cleared: '' },
    { labelFocus: 'real-input', typed: 'Motion Lab', cleared: 'Motion Lab' },
  ])
    assert.throws(() => assertAutomaticInteractionObservations('shadow-reference-target', [row]))
})
