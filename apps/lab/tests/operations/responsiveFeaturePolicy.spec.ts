import { describe, expect, it } from 'vitest'
import { isAllowedResponsiveFeatureRequest } from '../../scripts/responsive-feature-policy-v1.mjs'

const origin = 'http://127.0.0.1:5176'
const runtimePrefix = '/runtime/example/0123456789abcdef0123/'
const allowed = (url: string, method = 'GET') =>
  isAllowedResponsiveFeatureRequest({ origin, runtimePrefix, url, method })

describe('responsive feature network boundary', () => {
  it('allows the exact opaque wrapper and same snapshot GET/HEAD resources', () => {
    expect(allowed(`${origin}/verify`)).toBe(true)
    expect(allowed(`${origin}${runtimePrefix}index.html`)).toBe(true)
    expect(allowed(`${origin}${runtimePrefix}asset.js?v=1`, 'HEAD')).toBe(true)
  })
  it('rejects another origin, snapshot and every write/preflight method', () => {
    expect(allowed(`http://127.0.0.1:5175${runtimePrefix}asset.js`)).toBe(false)
    expect(allowed(`https://127.0.0.1:5176${runtimePrefix}asset.js`)).toBe(false)
    expect(allowed(`https://codepen.io${runtimePrefix}asset.js`)).toBe(false)
    expect(allowed(`${origin}/runtime/other/0123456789abcdef0123/asset.js`)).toBe(false)
    for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS'])
      expect(allowed(`${origin}${runtimePrefix}index.html`, method)).toBe(false)
  })
  it('rejects credentials, malformed URLs and normalized parent traversal', () => {
    expect(allowed(`http://name:password@127.0.0.1:5176${runtimePrefix}index.html`)).toBe(false)
    expect(allowed(`${origin}${runtimePrefix}%2e%2e/%2e%2e/admin`)).toBe(false)
    expect(allowed('javascript:alert(1)')).toBe(false)
    expect(allowed('not a URL')).toBe(false)
  })
})
