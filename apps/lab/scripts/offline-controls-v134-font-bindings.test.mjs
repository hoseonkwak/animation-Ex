import test from 'node:test'
import assert from 'node:assert/strict'
import { validateEmbeddedFontOmissionsV134 } from './offline-controls-v134.mjs'
const path = '/__embedded_fonts__/' + 'a'.repeat(64) + '.ttf'
const sha256 = 'b'.repeat(64)
const base = { hashes: [{ path, sha256, bytes: 123 }] }
const binding = { path, sha256, replacementBasis: 'own-native-arrows-system-font' }
test('font omission is tied to the exact baseline font bytes and explicit own symbol replacement', () => {
  assert.deepEqual(validateEmbeddedFontOmissionsV134(base, [binding]), [binding])
})
test('font omission rejects stale source hashes', () => {
  assert.throws(
    () => validateEmbeddedFontOmissionsV134(base, [{ ...binding, sha256: 'c'.repeat(64) }]),
    /SOURCE_CHANGED/,
  )
})
test('font omission rejects traversal, arbitrary JS, and unsupported font directories', () => {
  for (const invalidPath of [
    '/../secret.ttf',
    '/__codepen_assets__/' + 'a'.repeat(64) + '.js',
    '/custom/font.ttf',
  ]) {
    assert.throws(
      () => validateEmbeddedFontOmissionsV134(base, [{ ...binding, path: invalidPath }]),
      /BINDING_INVALID/,
    )
  }
})
test('font omission rejects duplicate paths and missing replacement evidence', () => {
  assert.throws(
    () => validateEmbeddedFontOmissionsV134(base, [binding, binding]),
    /BINDING_INVALID/,
  )
  assert.throws(
    () => validateEmbeddedFontOmissionsV134(base, [{ ...binding, replacementBasis: undefined }]),
    /BINDING_INVALID/,
  )
})
