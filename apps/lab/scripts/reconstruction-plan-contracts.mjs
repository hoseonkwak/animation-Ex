export function assertReconstructionPlanInputs(plans) {
  for (const plan of plans) {
    const repair = plan.offlineControlsRepairV65
    if (!repair) continue
    if (Object.hasOwn(repair, 'css'))
      throw new Error('UNSUPPORTED_REPAIR_CSS_FIELD_USE_LAYOUT_CSS: ' + plan.slug)
    if (Object.hasOwn(repair, 'layoutCss') && typeof repair.layoutCss !== 'string')
      throw new Error('REPAIR_LAYOUT_CSS_MUST_BE_STRING: ' + plan.slug)
  }
}
