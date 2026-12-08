import { describe, expect, it } from 'vitest'
import { repairResponsiveSourceV3 } from '../../scripts/reconstruction-layout-v3.mjs'
describe('root canvas reconstruction v3', () => {
  it('preserves original body nodes, order and handlers and never adds clipping', () => {
    const body =
      '<body><main><button onclick="act()">Test</button></main><script>function act(){}</script></body>'
    const result = repairResponsiveSourceV3('<head></head>' + body, {
      strategy: 'fit-root-canvas-v3',
    })
    expect(result).toContain(body)
    expect(result).not.toContain('overflow:hidden')
    expect(result).not.toContain('overflow: hidden')
    expect(result).toContain('data-motion-layout="fit-root-canvas-v3"')
  })
  it('fails closed on changed source counts', () => {
    expect(() =>
      repairResponsiveSourceV3('<head></head>', {
        strategy: 'fit-root-canvas-v3',
        patches: [{ before: 'old', after: 'new', expectedCount: 1 }],
      }),
    ).toThrow('RESPONSIVE_V3_SOURCE_COUNT')
  })
  it('only applies declared patches in the matching source file', () => {
    expect(
      repairResponsiveSourceV3(
        'original',
        { patches: [{ file: '/a.css', before: 'original', after: 'changed', expectedCount: 1 }] },
        '/a.css',
      ),
    ).toBe('changed')
    expect(
      repairResponsiveSourceV3(
        'original',
        { patches: [{ file: '/a.css', before: 'original', after: 'changed', expectedCount: 1 }] },
        '/b.css',
      ),
    ).toBe('original')
  })
  it('requires an explicit runtime prefix for internal vendor references', () => {
    const config = {
      patches: [
        {
          file: '/a.js',
          before: 'external',
          after: '__MOTION_RUNTIME_PREFIX__/local.js',
          expectedCount: 1,
        },
      ],
    }
    expect(() => repairResponsiveSourceV3('external', config, '/a.js')).toThrow(
      'RESPONSIVE_V3_PREFIX_REQUIRED',
    )
    expect(repairResponsiveSourceV3('external', config, '/a.js', '/runtime/a/b/')).toBe(
      '/runtime/a/b/local.js',
    )
  })
  it('rejects unsupported strategies and unsafe canvas values', () => {
    expect(() => repairResponsiveSourceV3('<head></head>', { strategy: 'other' })).toThrow(
      'UNSUPPORTED_RESPONSIVE_V3_STRATEGY',
    )
    expect(() =>
      repairResponsiveSourceV3('<head></head>', {
        strategy: 'fit-root-canvas-v3',
        designWidth: 9000,
      }),
    ).toThrow('INVALID_RESPONSIVE_V3_WIDTH')
    expect(() =>
      repairResponsiveSourceV3('<head></head>', {
        strategy: 'fit-root-canvas-v3',
        designWidthRatio: '2',
      }),
    ).toThrow('INVALID_RESPONSIVE_V3_RATIO')
  })
})
