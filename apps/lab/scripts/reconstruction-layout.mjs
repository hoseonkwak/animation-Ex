/* global document, innerWidth, innerHeight, getComputedStyle, addEventListener, requestAnimationFrame, setTimeout */
// Mobile-only fitting for fixed-width artwork. It never hides horizontal overflow.
export function fitDesignCanvas() {
  const html = document.documentElement
  const body = document.body
  if (!body) {
    addEventListener('DOMContentLoaded', fitDesignCanvas, { once: true })
    return
  }
  const properties = [
    'width',
    'min-width',
    'max-width',
    'height',
    'min-height',
    'zoom',
    'transform',
    'translate',
    'margin-left',
    'margin-right',
  ]
  const original = new Map(
    [html, body].map((element) => [
      element,
      properties.map((property) => [
        property,
        element.style.getPropertyValue(property),
        element.style.getPropertyPriority(property),
      ]),
    ]),
  )
  let pending = false
  const fit = () => {
    pending = false
    for (const [element, values] of original) {
      for (const [property, value, priority] of values) {
        if (value) element.style.setProperty(property, value, priority)
        else element.style.removeProperty(property)
      }
    }
    delete html.dataset.motionCanvasFit
    if (innerWidth > 640) return
    const visibleBounds = () => {
      const bounds = [...body.querySelectorAll('*')]
        .filter((element) => !['SCRIPT', 'STYLE', 'LINK', 'META'].includes(element.tagName))
        .map((element) => ({
          element,
          rect: element.getBoundingClientRect(),
          style: getComputedStyle(element),
        }))
        .filter(
          ({ rect, style }) =>
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== 'none' &&
            style.visibility !== 'hidden',
        )
      return {
        left: Math.min(0, ...bounds.map(({ rect }) => rect.left)),
        right: Math.max(innerWidth, ...bounds.map(({ rect }) => rect.right)),
      }
    }
    const before = visibleBounds()
    if (html.scrollWidth <= innerWidth + 2) return
    const width = Math.ceil(Math.max(innerWidth, html.scrollWidth, before.right - before.left))
    // Keep extremely large/unmeasurable scenes held for a source-specific repair.
    if (!Number.isFinite(width) || width > 4096 || width < 1) return
    let ratio = Math.min(1, (innerWidth - 2) / width)
    html.style.setProperty('width', width + 'px', 'important')
    html.style.setProperty('min-width', '0', 'important')
    html.style.setProperty('max-width', 'none', 'important')
    html.style.setProperty('zoom', String(ratio), 'important')
    body.style.setProperty('width', width + 'px', 'important')
    body.style.setProperty('min-width', '0', 'important')
    body.style.setProperty('max-width', 'none', 'important')
    body.style.setProperty('min-height', Math.ceil(innerHeight / ratio) + 'px', 'important')
    // A containing block preserves fixed-position artwork inside the fitted scene.
    if (getComputedStyle(body).transform === 'none')
      body.style.setProperty('transform', 'translateZ(0)')
    body.style.setProperty('margin-left', '0')
    body.style.setProperty('margin-right', '0')
    for (let iteration = 0; iteration < 4; iteration++) {
      const after = visibleBounds()
      if (after.left < -1) {
        const shift = Number.parseFloat(body.style.translate) || 0
        body.style.setProperty('translate', shift - after.left / ratio + 'px 0')
      }
      const extent = after.right - Math.min(0, after.left)
      if (extent <= innerWidth + 1) break
      ratio *= (innerWidth - 2) / extent
      html.style.setProperty('zoom', String(ratio), 'important')
    }
    html.dataset.motionCanvasFit = JSON.stringify({
      strategy: 'fit-design-canvas-v1',
      width,
      ratio,
    })
  }
  const schedule = () => {
    if (!pending) {
      pending = true
      requestAnimationFrame(() => requestAnimationFrame(fit))
    }
  }
  if (document.readyState === 'complete') schedule()
  else
    addEventListener(
      'load',
      () => {
        schedule()
        setTimeout(schedule, 500)
        setTimeout(schedule, 1500)
      },
      { once: true },
    )
  void document.fonts?.ready.then(schedule)
  addEventListener('resize', schedule)
}

export function injectReconstructionLayout(html, strategy = 'fit-design-canvas-v1') {
  if (strategy !== 'fit-design-canvas-v1') throw new Error('UNSUPPORTED_RECONSTRUCTION_LAYOUT')
  const script = `<script data-motion-layout="${strategy}">(${fitDesignCanvas.toString().replaceAll('\r\n', '\n')})()</script>`
  return /<\/head\s*>/i.test(html)
    ? html.replace(/<\/head\s*>/i, (match) => script + match)
    : script + html
}
