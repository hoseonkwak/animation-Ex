// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { PNG } from 'pngjs'
import {
  runtimeDocumentMatches,
  captureRuntimeSurface,
  countSurfaceForeground,
} from '../../scripts/runtime-surface-capture.mjs'
function frame(count: number) {
  const png = new PNG({ width: 10, height: 10 })
  png.data.fill(255)
  for (let i = 1; i <= count; i++) {
    png.data[i * 4] = 20
    png.data[i * 4 + 1] = 50
  }
  return PNG.sync.write(png)
}
describe('bounded surface observation without changing the foreground criterion', () => {
  it('preserves the 32-pixel requirement for a tiny source figure', () => {
    expect(countSurfaceForeground(frame(16))).toBe(16)
    expect(countSurfaceForeground(frame(60))).toBe(32)
  })
  it('observes a later visible phase and records every capture', async () => {
    const frames = [frame(0), frame(16), frame(60)]
    const waits: number[] = []
    const result = await captureRuntimeSurface(
      async () => frames.shift()!,
      async (ms: number) => {
        waits.push(ms)
      },
    )
    expect(waits).toEqual([350, 350])
    expect(
      result.captures.map((x: { foregroundPixelsAtLeast: number }) => x.foregroundPixelsAtLeast),
    ).toEqual([0, 16, 32])
    expect(result.foreground).toBe(32)
  })
  it('keeps an always-blank result below the gate and stops after five captures', async () => {
    const waits: number[] = []
    const result = await captureRuntimeSurface(
      async () => frame(0),
      async (ms: number) => {
        waits.push(ms)
      },
    )
    expect(result.foreground).toBe(0)
    expect(result.captures).toHaveLength(5)
    expect(waits.reduce((sum, ms) => sum + ms, 0)).toBe(1400)
  })
})

describe('runtime document identity with an initial fragment', () => {
  const expected = 'https://lab.test/runtime/example/version/index.html'
  it('accepts only fragment differences in the same document', () => {
    expect(runtimeDocumentMatches(expected + '#slide-1', expected)).toBe(true)
    expect(runtimeDocumentMatches(new URL(expected + '#slide-2'), expected)).toBe(true)
  })
  it.each([
    'https://other.test/runtime/example/version/index.html#slide-1',
    'https://lab.test/runtime/other/version/index.html#slide-1',
    'https://lab.test/runtime/example/old/index.html#slide-1',
    'https://lab.test/runtime/example/version/',
    'https://lab.test/runtime/example/version/index.html?other=1',
    'javascript:alert(1)',
  ])('rejects a different document: %s', (actual) => {
    expect(runtimeDocumentMatches(actual, expected)).toBe(false)
  })
})
