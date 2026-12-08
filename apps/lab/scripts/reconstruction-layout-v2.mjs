/* global document, innerWidth, getComputedStyle, addEventListener, requestAnimationFrame, setTimeout */
// A separate body-coordinate fit for desktop overflow and v1's mobile exceptions.
export function fitBodyCanvasV2(configuration = {}) {
  if (!document.body) {
    addEventListener('DOMContentLoaded', () => fitBodyCanvasV2(configuration), { once: true })
    return
  }
  const html = document.documentElement
  const body = document.body
  const properties = [
    'width',
    'min-width',
    'max-width',
    'zoom',
    'box-sizing',
    'transform',
    'translate',
    'margin-left',
    'margin-right',
  ]
  let saved = null
  let pending = false
  function restore() {
    if (!saved) return
    for (const [element, values] of saved) {
      for (const [property, value, priority] of values) {
        if (value) element.style.setProperty(property, value, priority)
        else element.style.removeProperty(property)
      }
    }
    delete html.dataset.motionCanvasFitV2
  }
  function paintedBounds() {
    let left = 0
    let right = 0
    for (const element of body.querySelectorAll('*')) {
      if (['SCRIPT', 'STYLE', 'LINK', 'META'].includes(element.tagName)) continue
      const style = getComputedStyle(element)
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)
        continue
      const rect = element.getBoundingClientRect()
      if (!rect.width || !rect.height) continue
      let x1 = rect.left
      let x2 = rect.right
      for (
        let ancestor = element.parentElement;
        ancestor && ancestor !== html;
        ancestor = ancestor.parentElement
      ) {
        const parentStyle = getComputedStyle(ancestor)
        if (parentStyle.visibility === 'hidden' || Number(parentStyle.opacity) === 0) {
          x2 = x1
          break
        }
        if (['hidden', 'clip'].includes(parentStyle.overflowX)) {
          const clip = ancestor.getBoundingClientRect()
          x1 = Math.max(x1, clip.left)
          x2 = Math.min(x2, clip.right)
        }
      }
      if (x2 > x1) {
        left = Math.min(left, x1)
        right = Math.max(right, x2)
      }
    }
    return { left, right }
  }
  function fit() {
    pending = false
    restore()
    const before = paintedBounds()
    const minimum = Math.max(
      Number(configuration.designWidth ?? 0),
      innerWidth * Number(configuration.designWidthRatio ?? 0),
    )
    if (
      html.scrollWidth <= innerWidth + 2 &&
      before.left >= -2 &&
      before.right <= innerWidth + 2 &&
      minimum <= innerWidth
    )
      return
    const width = Math.ceil(
      Math.max(innerWidth, minimum, html.scrollWidth, before.right - before.left),
    )
    if (!Number.isFinite(width) || width > 8192 || width < 1) return
    if (!saved)
      saved = new Map(
        [html, body].map((element) => [
          element,
          properties.map((property) => [
            property,
            element.style.getPropertyValue(property),
            element.style.getPropertyPriority(property),
          ]),
        ]),
      )
    html.style.setProperty('width', '100%', 'important')
    html.style.setProperty('min-width', '0', 'important')
    html.style.setProperty('max-width', '100%', 'important')
    html.style.setProperty('box-sizing', 'border-box', 'important')
    body.style.setProperty('width', width + 'px', 'important')
    body.style.setProperty('min-width', '0', 'important')
    body.style.setProperty('max-width', 'none', 'important')
    body.style.setProperty('box-sizing', 'border-box', 'important')
    body.style.setProperty('margin-left', '0')
    body.style.setProperty('margin-right', '0')
    body.style.setProperty(
      'min-height',
      Math.max(globalThis.innerHeight, Number.parseFloat(getComputedStyle(body).minHeight) || 0) +
        'px',
      'important',
    )
    if (getComputedStyle(body).transform === 'none')
      body.style.setProperty('transform', 'translateZ(0)')
    let ratio = Math.min(1, (innerWidth - 6) / width)
    body.style.setProperty('zoom', String(ratio), 'important')
    for (let iteration = 0; iteration < 8; iteration++) {
      const after = paintedBounds()
      if (after.left < -1) {
        const shift = Number.parseFloat(body.style.translate) || 0
        body.style.setProperty('translate', shift - after.left / ratio + 'px 0')
      }
      const extent = Math.max(html.scrollWidth, after.right - Math.min(0, after.left))
      if (extent <= innerWidth + 1 && after.left >= -1) break
      const next = (ratio * (innerWidth - 6)) / extent
      if (next < 0.04) break
      ratio = next
      body.style.setProperty('zoom', String(ratio), 'important')
    }
    const bodyStyle = getComputedStyle(body)
    const bodyHeight = body.getBoundingClientRect().height
    if (
      ['static', 'relative'].includes(bodyStyle.position) &&
      ['auto', '0px'].includes(bodyStyle.top) &&
      bodyHeight > 0 &&
      bodyHeight < globalThis.innerHeight
    )
      body.style.setProperty(
        'margin-top',
        (globalThis.innerHeight - bodyHeight) / (2 * ratio) + 'px',
        'important',
      )
    html.dataset.motionCanvasFitV2 = JSON.stringify({
      strategy: 'fit-body-canvas-v2',
      width,
      ratio,
    })
  }
  const schedule = () => {
    if (pending) return
    pending = true
    requestAnimationFrame(() => requestAnimationFrame(fit))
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
  addEventListener(
    'click',
    () => {
      schedule()
      setTimeout(schedule, 600)
      setTimeout(schedule, 1600)
    },
    true,
  )
  addEventListener('input', schedule, true)
  addEventListener(
    'change',
    () => {
      schedule()
      setTimeout(schedule, 600)
    },
    true,
  )
}

export function injectReconstructionLayoutV2(html, configuration = {}) {
  if (!configuration || typeof configuration !== 'object' || Array.isArray(configuration))
    throw new Error('INVALID_RECONSTRUCTION_LAYOUT_CONFIG')
  if (configuration.strategy && configuration.strategy !== 'fit-body-canvas-v2')
    throw new Error('UNSUPPORTED_RECONSTRUCTION_LAYOUT_V2')
  if (
    configuration.designWidth != null &&
    (!Number.isFinite(configuration.designWidth) ||
      configuration.designWidth < 1 ||
      configuration.designWidth > 8192)
  )
    throw new Error('INVALID_RECONSTRUCTION_DESIGN_WIDTH')
  if (
    configuration.designWidthRatio != null &&
    (!Number.isFinite(configuration.designWidthRatio) ||
      configuration.designWidthRatio < 1 ||
      configuration.designWidthRatio > 4)
  )
    throw new Error('INVALID_RECONSTRUCTION_DESIGN_RATIO')
  const replaceUnique = (before, after) => {
    if (html.split(before).length !== 2) throw new Error('LAYOUT_SOURCE_PATCH_MISMATCH')
    html = html.replace(before, () => after)
  }
  if (configuration.sourcePatch === 'text-plane-intrinsic-width-v1') {
    replaceUnique(
      '.text h1 {',
      '.text h1 {\n  display: inline-block; width: max-content; max-width: none;',
    )
  } else if (configuration.sourcePatch === 'matter-dom-viewport-v1') {
    replaceUnique('.anarchy {', '.anarchy {\n  left: 0; top: 0;')
    replaceUnique(
      'Body.setPosition(walls[1], { x: document.body.clientWidth + 50, y: 0 });',
      'Body.setPosition(walls[1], { x: window.innerWidth + 50, y: 0 });',
    )
  } else if (configuration.sourcePatch === 'opaque-manual-focus-v1') {
    replaceUnique(
      '<input autofocus="" placeholder="Username" type="text">',
      '<input placeholder="Username" type="text">',
    )
  } else if (configuration.sourcePatch) throw new Error('UNSUPPORTED_LAYOUT_SOURCE_PATCH')
  const options = {
    ...(configuration.designWidth ? { designWidth: configuration.designWidth } : {}),
    ...(configuration.designWidthRatio ? { designWidthRatio: configuration.designWidthRatio } : {}),
  }
  const script = `<script data-motion-layout="fit-body-canvas-v2">(${fitBodyCanvasV2.toString().replaceAll('\r\n', '\n')})(${JSON.stringify(options)})</script>`
  return /<\/head\s*>/i.test(html)
    ? html.replace(/<\/head\s*>/i, (match) => script + match)
    : script + html
}
