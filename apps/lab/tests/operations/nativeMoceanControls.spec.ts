// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairNativeMoceanModal } from '../../scripts/native-mocean-controls.mjs'

describe('기존 모달의 네이티브 controller 수선', () => {
  it('누락된 controller와 미사용 jQuery만 교체하고 효과 CSS·HTML을 보존한다', () => {
    const source =
      '<html><head><style>.mocean-show.slide-in-top .mocean-content{transform:translateY(0)}</style></head><body><button data-mocean-type="slide-in-top">Open</button><div id="mocean-modal-wrap"><div id="mocean-modal"></div></div><script src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.1.1/jquery.min.js"></script><script src="https://assets.codepen.io/392/mocean-modals.js"></script></body></html>'
    const output = repairNativeMoceanModal(source)
    expect(output).not.toContain('src="https://assets.codepen.io/392/mocean-modals.js"')
    expect(output).not.toContain(
      'src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.1.1/jquery.min.js"',
    )
    expect(output).toContain('.mocean-show.slide-in-top .mocean-content{transform:translateY(0)}')
    expect(output).toContain('data-mocean-type="slide-in-top"')
    expect(output).toContain('native-mocean-modal-controller-v1')
    expect(output).toContain("event.key === 'Escape'")
  })
  it('다른 앱에서 jQuery를 참조하면 제거하지 않고 구조가 다르면 수선하지 않는다', () => {
    const source =
      '<head></head><button data-mocean-type="bounce">Open</button><div id="mocean-modal-wrap"><div id="mocean-modal"></div></div><script src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.1.1/jquery.min.js"></script><script src="https://assets.codepen.io/392/mocean-modals.js"></script><script>$("button").focus()</script>'
    expect(repairNativeMoceanModal(source)).toContain(
      'src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.1.1/jquery.min.js"',
    )
    expect(() => repairNativeMoceanModal('<head></head>')).toThrow('MOCEAN_REPAIR_SOURCE_CHANGED')
  })
})
