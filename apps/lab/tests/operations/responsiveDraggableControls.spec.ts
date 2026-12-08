// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { openResponsiveDraggableMenu } from '../../scripts/responsive-draggable-controls.mjs'

afterEach(() => vi.unstubAllGlobals())

describe('원본 draggable menu의 화면 안 펼침', () => {
  function open(width: number, height: number, left: number, top: number) {
    const animation = vi.fn()
    vi.stubGlobal('innerWidth', width)
    vi.stubGlobal('innerHeight', height)
    vi.stubGlobal('anime', animation)
    const followers = Array.from({ length: 4 }, () => ({ $element: [{}], next: null }))
    followers.forEach((item, index) => Object.assign(item, { next: followers[index + 1] }))
    const element = Object.assign(
      [{ getBoundingClientRect: () => ({ left, right: left + 40, top, bottom: top + 40 }) }],
      { css: (property: string) => (property === 'left' ? left : top) },
    )
    const menu = { first: { $element: element, next: followers[0] }, status: 'closed' }
    openResponsiveDraggableMenu.call(menu)
    return { menu, frames: animation.mock.calls.map(([frame]) => frame) }
  }

  it('넓은 화면은 원본처럼 가로로 펼치고 모든 follower를 갱신한다', () => {
    const { menu, frames } = open(1280, 800, 620, 380)
    expect(menu.status).toBe('open')
    expect(frames).toHaveLength(4)
    expect(frames.map((frame) => frame.left)).toEqual([670, 720, 770, 820])
    expect(frames.every((frame) => frame.top === 380)).toBe(true)
  })

  it('좁은 화면은 세로 여유 공간 방향으로 펼쳐 화면 안에 남긴다', () => {
    const { frames } = open(390, 844, 175, 400)
    expect(frames.every((frame) => frame.left === 175)).toBe(true)
    expect(frames.every((frame) => frame.top >= 0 && frame.top + 40 <= 844)).toBe(true)
    expect(new Set(frames.map((frame) => frame.top)).size).toBe(4)
  })
})
