import { describe, it, expect } from 'vitest'
import { legacyZdogBezierPointsV1 as points } from '../../scripts/legacy-zdog-path-v1.mjs'
describe('current cubic path to source Zdog point contract', () => {
  it('keeps the starting anchor and both controls before the cubic end anchor', () => {
    const parse = () => [[0, 1, 2, 3, 4, 5, 6, 7]]
    expect(points('M...', {}, parse)).toEqual([
      { x: 0, y: 1 },
      { x: 2, y: 3 },
      { x: 4, y: 5 },
      { x: 6, y: 7 },
    ])
  })
  it('applies explicit source offset to every anchor and control', () => {
    expect(points('M...', { offsetX: -10, offsetY: 4 }, () => [[0, 1, 2, 3, 4, 5, 6, 7]])).toEqual([
      { x: -10, y: 5 },
      { x: -8, y: 7 },
      { x: -6, y: 9 },
      { x: -4, y: 11 },
    ])
  })
  it('fails on multi-path, malformed control counts, or nonfinite data instead of fabricating a shape', () => {
    expect(() => points('x', {}, () => [[0, 0, 1, 1]])).toThrow('SINGLE_CUBIC_SUBPATH_REQUIRED')
    expect(() =>
      points('x', {}, () => [
        [0, 0, 1, 1, 2, 2, 3, 3],
        [0, 0],
      ]),
    ).toThrow('SINGLE_CUBIC_SUBPATH_REQUIRED')
    expect(() => points('x', {}, () => [[0, 0, 1, 1, 2, 2, NaN, 3]])).toThrow(
      'FINITE_PATH_COORDINATES_REQUIRED',
    )
  })
})
