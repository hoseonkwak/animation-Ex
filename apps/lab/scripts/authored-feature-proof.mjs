const sha = (value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
export function featureCapturePair(row) {
  const first = row.firstCaptureSha256 ?? row.captureSha256?.first
  const candidates = [row.afterCaptureSha256, row.finalCaptureSha256, row.captureSha256?.second]
  const after = candidates.find((value) => sha(value) && value !== first)
  return sha(first) && after ? { first, after } : null
}
export function verifiedAuthoredFeatureRuns(report, identity, viewport) {
  if (!report.complete || !Array.isArray(report.items)) return null
  const rows = report.items.filter(
    (row) =>
      row.slug === identity.slug &&
      row.version === identity.version &&
      row.sourceSignature === identity.sourceSignature &&
      row.artifactSha256 === identity.artifactSha256 &&
      row.width === viewport.width &&
      row.height === viewport.height &&
      row.passed === true &&
      Array.isArray(row.errors) &&
      !row.errors.length &&
      row.overflow === false &&
      typeof row.check === 'string' &&
      row.check.length > 3 &&
      (!row.sandbox || row.sandbox === 'allow-scripts') &&
      featureCapturePair(row),
  )
  const runs = [1, 2].map((run) => rows.find((row) => row.run === run))
  if (runs.some((row) => !row)) return null
  return runs.map((row) => ({
    run: row.run,
    check: row.check,
    captureSha256: featureCapturePair(row),
    ...(row.changedPixelRatio !== undefined ? { changedPixelRatio: row.changedPixelRatio } : {}),
    ...(row.observation ? { observation: row.observation } : {}),
  }))
}
