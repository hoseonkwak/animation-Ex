// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createFloatingTypefaceV1 } from '../../scripts/responsive-floating-typeface-v1.mjs'

describe('independent floating sample typeface', () => {
  it('creates valid solid 3D geometry with the exact official Three 0.108 parser', () => {
    const three: Record<string, unknown> = {}
    runInNewContext(
      readFileSync(
        new URL(
          '../../content/reconstruction-dependencies/responsive-transfer-three-0.108.0/three.min.js',
          import.meta.url,
        ),
        'utf8',
      ),
      { exports: three, module: { exports: three } },
    )
    const api = three as unknown as {
      FontLoader: new () => { parse(value: unknown): unknown }
      TextGeometry: new (
        text: string,
        options: object,
      ) => {
        vertices: { x: number; y: number; z: number }[]
        faces: unknown[]
        boundingBox: { max: { x: number; y: number } }
        computeBoundingBox(): void
        dispose(): void
      }
    }
    const font = new api.FontLoader().parse(createFloatingTypefaceV1())
    const geometry = new api.TextGeometry('floating', {
      font,
      size: 120,
      height: 60,
      bevelEnabled: true,
      bevelThickness: 10,
      bevelSize: 6,
      bevelSegments: 8,
      curveSegments: 12,
    })
    geometry.computeBoundingBox()
    expect(geometry.vertices.length).toBeGreaterThan(1000)
    expect(geometry.faces.length).toBeGreaterThan(1000)
    for (const vertex of geometry.vertices)
      expect([vertex.x, vertex.y, vertex.z].every(Number.isFinite)).toBe(true)
    expect(geometry.boundingBox.max.x).toBeGreaterThan(500)
    expect(geometry.boundingBox.max.y).toBeGreaterThan(80)
    geometry.dispose()
  })
  it('fails closed for a source string outside the explicitly authored glyph set', () => {
    expect(() => createFloatingTypefaceV1('unrelated')).toThrow(
      'UNSUPPORTED_FLOATING_FONT_CHARACTER',
    )
  })
})
