// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairNativeBirdSprite } from '../../scripts/native-bird-controls.mjs'

describe('원본 버튼 동작을 보존하는 직접 제작 새 sprite', () => {
  it('새 날개 4개 프레임을 생성하고 버튼과 fly-cycle 동작은 유지한다', () => {
    const input =
      '<style>.button-bird{background:url("http://cfriedri.ch/codepen/04/birds.svg")}@keyframes fly-cycle{to{background-position:-360px 0}}</style><script>button.classList.toggle("active")</script>'
    const output = repairNativeBirdSprite(input)
    const encoded = output.match(/data:image\/svg\+xml,([^"]+)/)?.[1]
    expect(encoded).toBeDefined()
    const svg = decodeURIComponent(encoded!)
    expect(svg).toContain('width="480" height="33"')
    expect(svg.match(/<path/g)).toHaveLength(4)
    expect(svg).toContain('translate(360 0)')
    expect(output).toContain('@keyframes fly-cycle{to{background-position:-360px 0}}')
    expect(output).toContain('button.classList.toggle("active")')
    expect(output).not.toContain('http://cfriedri.ch')
  })
  it('다른 예제에는 강제로 적용하지 않는다', () => {
    expect(() => repairNativeBirdSprite('<button>Unrelated example</button>')).toThrow(
      'BIRD_SPRITE_SOURCE_CHANGED',
    )
  })
})
