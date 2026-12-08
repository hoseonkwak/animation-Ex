export function reconstructionActivityPassed({
  activity,
  inputActivity,
  interaction,
  scrollActivity,
  scrollEvidence,
}) {
  return (
    activity >= 0.00002 ||
    (inputActivity >= 0.00002 && interaction === 'observed-input-probe') ||
    (scrollActivity >= 0.00002 &&
      scrollEvidence?.after !== scrollEvidence?.before &&
      scrollEvidence?.changedStyles > 0)
  )
}
