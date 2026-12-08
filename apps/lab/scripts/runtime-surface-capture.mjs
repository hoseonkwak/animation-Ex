import { URL } from 'node:url'
import { createHash } from 'node:crypto'
import { PNG } from 'pngjs'
export const MINIMUM_SURFACE_FOREGROUND = 32
export function countSurfaceForeground(bytes) {
  const png = PNG.sync.read(bytes)
  let foreground = 0
  for (let i = 0; i < png.data.length && foreground < MINIMUM_SURFACE_FOREGROUND; i += 4) {
    if (
      Math.abs(png.data[i] - png.data[0]) +
        Math.abs(png.data[i + 1] - png.data[1]) +
        Math.abs(png.data[i + 2] - png.data[2]) >
      24
    )
      foreground++
  }
  return foreground
}
// The initial 2.5-second wait is performed by the caller. These are additional real waits.
export async function captureRuntimeSurface(capture, wait) {
  const captures = []
  const startedAt = Date.now()
  let bytes, foreground
  for (const delay of [0, 350, 350, 350, 350]) {
    if (delay) await wait(delay)
    bytes = await capture()
    foreground = countSurfaceForeground(bytes)
    captures.push({
      elapsedMs: Date.now() - startedAt,
      foregroundPixelsAtLeast: foreground,
      captureSha256: createHash('sha256').update(bytes).digest('hex'),
    })
    if (foreground >= MINIMUM_SURFACE_FOREGROUND) break
  }
  return { bytes, foreground, captures }
}

export function runtimeDocumentMatches(actual, expected) {
  try {
    const current = new URL(String(actual)),
      target = new URL(String(expected))
    return (
      current.origin === target.origin &&
      current.pathname === target.pathname &&
      current.search === target.search
    )
  } catch {
    return false
  }
}
