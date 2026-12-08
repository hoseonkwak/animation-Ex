// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairReconstructionCode } from '../../scripts/reconstruction-code-repairs.mjs'
describe('사례별 실행 호환성 수선', () => {
  const unused =
    '<script src="https://cdn.jsdelivr.net/npm/tiny-emitter@2.1.0/index.min.js"></script>'
  it('실제 사용하지 않는 CommonJS 선언만 제거한다', () => {
    const main = '<script>startWebGLSlider()</script>'
    expect(repairReconstructionCode(unused + main, 'remove-unused-tiny-emitter-2.1.0')).toBe(main)
    expect(() =>
      repairReconstructionCode(
        unused + '<script>new TinyEmitter()</script>',
        'remove-unused-tiny-emitter-2.1.0',
      ),
    ).toThrow('EMITTER_IS_REFERENCED')
    expect(() => repairReconstructionCode(main, 'remove-unused-tiny-emitter-2.1.0')).toThrow(
      'REPAIR_SOURCE_CHANGED',
    )
  })
})
