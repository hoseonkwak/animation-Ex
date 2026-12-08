// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { reconstructionOrigins } from '../../scripts/reconstruction-network-policy.mjs'

describe('reconstruction runtime origin override', () => {
  it('preserves existing policies when no narrower scope is requested', () => {
    const origins = ['https://cdn.example.com']
    expect(reconstructionOrigins(origins, undefined)).toBe(origins)
    expect(reconstructionOrigins(origins, {})).toBe(origins)
  })
  it('allows a verified package to remove all inherited external origins', () => {
    expect(reconstructionOrigins(['https://unused.example.com'], { runtimeOrigins: [] })).toEqual(
      [],
    )
  })
  it.each([null, 'https://external.example.com', ['https://external.example.com']])(
    'rejects malformed or broader overrides',
    (runtimeOrigins) => {
      expect(() => reconstructionOrigins([], { runtimeOrigins })).toThrow(
        'LOCAL_ONLY_RUNTIME_ORIGIN_OVERRIDE_REQUIRED',
      )
    },
  )
})
