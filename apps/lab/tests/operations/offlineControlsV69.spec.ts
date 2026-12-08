import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
const root = 'content/reconstruction-dependencies/snapsvg-0.5.1-csp-controls-v69/'
const metadata = JSON.parse(readFileSync(root + 'SOURCE.json', 'utf8'))
const hash = (b: Buffer) => createHash('sha256').update(b).digest('hex')
describe('Snap SVG CSP path interpolator', () => {
  it('binds exact single official generator patch and packaged derivative/license', () => {
    const original = readFileSync(
        'content/reconstruction-dependencies/snapsvg-0.5.1-visuals-v10/snap.svg-min.js',
        'utf8',
      ),
      patched = readFileSync(root + 'snap.svg-min.js', 'utf8')
    expect(original.split(metadata.exactPatch.before)).toHaveLength(2)
    expect(patched).toBe(original.replace(metadata.exactPatch.before, metadata.exactPatch.after))
    expect(hash(Buffer.from(original))).toBe(metadata.originalRuntimeSha256)
    expect(hash(Buffer.from(patched))).toBe(metadata.runtimeSha256)
    expect(patched).not.toContain('Function(')
    expect(readFileSync(root + 'LICENSE.txt', 'utf8')).toContain('Modification notice')
  })
  it('preserves command/arity and exact coordinate order without dynamic compilation', () => {
    const factory = runInNewContext(
      '(' + metadata.exactPatch.after + ')',
      {
        Snap: {
          path: {
            toString: function (this: unknown) {
              return JSON.stringify(this)
            },
          },
        },
      },
      { contextCodeGeneration: { strings: false, wasm: false } },
    )
    const fixtures = [
      {
        shape: [['m', 1, 2, 3, 4, 5, 6]],
        values: [1, 0, 0, 1, -336, 0],
        want: [['m', 1, 0, 0, 1, -336, 0]],
      },
      {
        shape: [['M', 0, 0], ['L', 1, 2], ['Z']],
        values: [-0.25, 1.125, 345.125, -6],
        want: [['M', -0.25, 1.125], ['L', 345.125, -6], ['Z']],
      },
      { shape: [], values: [], want: [] },
    ]
    for (const item of fixtures) {
      const interpolate = factory(item.shape)
      expect(interpolate(item.values)).toBe(JSON.stringify(item.want))
      expect(interpolate(item.values)).toBe(JSON.stringify(item.want))
    }
  })
})
