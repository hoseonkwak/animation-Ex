// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { assertReconstructionPlanInputs } from '../../scripts/reconstruction-plan-contracts.mjs'

describe.each(['offlineControlsRepairV65', 'offlineControlsRepairV94'])(
  'repair input fields before artifact generation: %s',
  (repairKey) => {
    it('accepts the documented layoutCss field and optional omission', () => {
      expect(() =>
        assertReconstructionPlanInputs([
          { slug: 'one', [repairKey]: { layoutCss: '.demo{width:100%}' } },
          { slug: 'two', [repairKey]: {} },
          { slug: 'other', offlineControlsRepairV46: { css: 'legacy unrelated metadata' } },
        ]),
      ).not.toThrow()
    })
    it('rejects the ignored css typo even when copied layoutCss is also present', () => {
      expect(() =>
        assertReconstructionPlanInputs([
          { slug: 'wrong', [repairKey]: { css: '.new{}', layoutCss: '.old{}' } },
        ]),
      ).toThrow('UNSUPPORTED_REPAIR_CSS_FIELD_USE_LAYOUT_CSS: wrong')
    })
    it.each([null, 42, {}])('rejects non-string layoutCss instead of coercing it', (layoutCss) => {
      expect(() =>
        assertReconstructionPlanInputs([{ slug: 'wrong', [repairKey]: { layoutCss } }]),
      ).toThrow('REPAIR_LAYOUT_CSS_MUST_BE_STRING: wrong')
    })
  },
)
