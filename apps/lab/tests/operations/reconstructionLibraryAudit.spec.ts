import { describe, it, expect } from 'vitest'
import { historicalRestrictedLibraryReason as reason } from '../../scripts/reconstruction-library-audit-v1.mjs'
describe('historical restricted library banners', () => {
  it('blocks the old domain-only trial before execution', () => {
    expect(reason('/*! VERSION: 0.7.0 (only for trial use on codepen.io!) */')).toBe(
      'HISTORICAL_CODEPEN_ONLY_TRIAL',
    )
  })
  it('blocks specifically membership-only plugin distribution banners', () => {
    expect(
      reason(
        '/*! DrawSVGPlugin is a Club GreenSock membership benefit; You must have a valid membership */',
      ),
    ).toBe('HISTORICAL_MEMBERSHIP_ONLY_DISTRIBUTION')
  })
  it('keeps current official Standard No Charge bytes distinct from old membership files', () => {
    expect(
      reason('/*! MorphSVGPlugin 3.15.0 @license Subject to https://gsap.com/standard-license */'),
    ).toBeNull()
    expect(
      reason(
        '/*! TweenMax 2.1.4 This work is subject to standard-license or for Club GreenSock members, the issued agreement */',
      ),
    ).toBeNull()
  })
})
