// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { authoredTextMotionCompositionV1 } from '../../scripts/responsive-authored-text-motion-v1.mjs'

describe('미복구 Lottie 자료의 명시적 독립 벡터 샘플', () => {
  it('외부 그림/폰트나 원본 복구 주장을 포함하지 않고 두 샘플을 결정적으로 생성한다', () => {
    for (const kind of ['interactive-text', 'balance-drop']) {
      const data = authoredTextMotionCompositionV1(kind)
      expect(JSON.stringify(data)).toBe(JSON.stringify(authoredTextMotionCompositionV1(kind)))
      expect(data.meta.originalAnimationJsonRecovered).toBe(false)
      expect(data.meta.originalNewtonSolverRecovered).toBe(false)
      expect(data.meta.license).toBe('CC0-1.0')
      expect(data.assets).toEqual([])
      expect(JSON.stringify(data)).not.toMatch(/https?:|fonts|data:image/)
      expect(data.fr).toBe(30)
      expect(data.op).toBe(180)
      expect(data.layers).toHaveLength(kind === 'interactive-text' ? 6 : 9)
    }
  })
  it('글자가 중력으로 낙하하고 반발 후 바닥 위에서 멈춘다', () => {
    const data = authoredTextMotionCompositionV1('interactive-text')
    for (const layer of data.layers) {
      const y = layer.ks.p.k.map((k: { s: number[] }) => k.s[1])
      expect(y[0]).toBeLessThan(0)
      expect(y.at(-1)).toBe(180)
      expect(Math.max(...y)).toBeLessThanOrEqual(180)
      expect(y.some((v: number, i: number) => i > 0 && v > y[i - 1])).toBe(true)
      expect(y.some((v: number, i: number) => i > 0 && v < y[i - 1])).toBe(true)
      expect(layer.ks.p.k.every((k: { s: number[] }) => k.s.every(Number.isFinite))).toBe(true)
    }
  })
  it('일곱 글자의 균형 하중은 최종 대칭 상태에서 지지대를 수평으로 돌려놓는다', () => {
    const data = authoredTextMotionCompositionV1('balance-drop')
    const beam = data.layers.find((layer: { nm: string }) => layer.nm === 'Authored balancing beam')
    const angle = beam.ks.r.k.map((k: { s: number[] }) => k.s[0])
    expect(Math.max(...angle.map(Math.abs))).toBeLessThanOrEqual(7)
    expect(angle.some((v: number) => Math.abs(v) > 1)).toBe(true)
    expect(Math.abs(angle.at(-1))).toBeLessThan(0.01)
    for (const layer of data.layers.slice(0, 7)) {
      expect(Math.abs(layer.ks.p.k.at(-1).s[1] - 258)).toBeLessThan(0.1)
    }
  })
  it('SVG group 안에 shape transform을 두어 실제4.6.10 root-null 오류의 재발을 막는다', () => {
    for (const kind of ['interactive-text', 'balance-drop']) {
      for (const layer of authoredTextMotionCompositionV1(kind).layers) {
        expect(layer.shapes).toHaveLength(1)
        expect(layer.shapes[0].ty).toBe('gr')
        expect(layer.shapes[0].it.at(-1).ty).toBe('tr')
      }
    }
  })
  it('정의하지 않은 애니메이션 종류는 생성하지 않는다', () => {
    expect(() => authoredTextMotionCompositionV1('unverified-original')).toThrow(
      'UNSUPPORTED_AUTHORED_COMPOSITION',
    )
  })
})
