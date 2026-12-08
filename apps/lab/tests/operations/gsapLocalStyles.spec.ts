import { describe, expect, it } from 'vitest'
import { rewriteGsapLocalStyles } from '../../scripts/gsap-local-styles.mjs'
describe('source-bound GSAP local style reconstruction', () => {
  const prepared = {
    repair: {
      patches: [{ before: '<link href="external">', after: '', expectedCount: 2 }],
      baselineCss: 'html,body{margin:0;padding:0}',
    },
  }
  it('removes only declared links and keeps source script and body', () => {
    const result = rewriteGsapLocalStyles(
      '<head><link href="external"><link href="external"></head><body><svg></svg><script>animate()</script></body>',
      prepared,
    )
    expect(result).not.toContain('href="external"')
    expect(result).toContain('<body><svg></svg><script>animate()</script></body>')
    expect(result).toContain('html,body{margin:0;padding:0}')
  })
  it('fails closed for changed source counts', () => {
    expect(() => rewriteGsapLocalStyles('<head><link href="external"></head>', prepared)).toThrow(
      'GSAP_LOCAL_STYLE_PATCH_COUNT',
    )
  })
  it('leaves sources outside the repair manifest unchanged', () => {
    expect(rewriteGsapLocalStyles('<body>source</body>', null)).toBe('<body>source</body>')
  })
})
