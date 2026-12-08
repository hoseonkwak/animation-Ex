// Newly authored CC0 adapter from the current public raw cubic-path API to Zdog point objects.
// It does not edit or impersonate a removed MorphSVG library API.
export function legacyZdogBezierPointsV1(
  path,
  options = {},
  parser = globalThis.MorphSVGPlugin?.stringToRawPath,
) {
  if (typeof parser !== 'function') throw new Error('CURRENT_MORPH_PATH_PARSER_REQUIRED')
  const raw = parser(path)
  if (
    !Array.isArray(raw) ||
    raw.length !== 1 ||
    !Array.isArray(raw[0]) ||
    raw[0].length < 8 ||
    (raw[0].length - 2) % 6 !== 0
  )
    throw new Error('SINGLE_CUBIC_SUBPATH_REQUIRED')
  const offsetX = options.offsetX ?? 0,
    offsetY = options.offsetY ?? 0
  if (!Number.isFinite(offsetX) || !Number.isFinite(offsetY) || !raw[0].every(Number.isFinite))
    throw new Error('FINITE_PATH_COORDINATES_REQUIRED')
  const points = []
  for (let i = 0; i < raw[0].length; i += 2)
    points.push({ x: raw[0][i] + offsetX, y: raw[0][i + 1] + offsetY })
  return points
}
