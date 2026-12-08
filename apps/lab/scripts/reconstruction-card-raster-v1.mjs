/* global document, getComputedStyle, Path2D */
// Newly authored CC0 renderer for an independently reconstructed card drawing.
// This paints source layout primitives; it is not a browser screenshot or html2canvas clone.
export function rasterizeSourceCardV1(element) {
  const bounds = element.getBoundingClientRect()
  if (!bounds.width || !bounds.height) throw new Error('CARD_LAYOUT_EMPTY')
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(element.offsetWidth || bounds.width))
  canvas.height = Math.max(1, Math.ceil(element.offsetHeight || bounds.height))
  const context = canvas.getContext('2d')
  const sx = canvas.width / bounds.width
  const sy = canvas.height / bounds.height
  const transparent = (value) => !value || value === 'transparent' || value === 'rgba(0, 0, 0, 0)'
  const paint = (node, parentOpacity = 1) => {
    const style = getComputedStyle(node)
    if (style.display === 'none' || style.visibility === 'hidden') return
    const box = node.getBoundingClientRect()
    const x = (box.left - bounds.left) * sx
    const y = (box.top - bounds.top) * sy
    const width = box.width * sx
    const height = box.height * sy
    if (!width || !height) return
    context.save()
    const parsedOpacity = Number.parseFloat(style.opacity)
    const opacity = Number.isFinite(parsedOpacity) ? parsedOpacity : 1
    context.globalAlpha = parentOpacity * opacity
    let fill = transparent(style.backgroundColor) ? null : style.backgroundColor
    if (style.backgroundImage.startsWith('linear-gradient(')) {
      const colors = style.backgroundImage.match(/rgba?\([^)]*\)|#[a-f\d]{3,8}\b/gi) ?? []
      if (colors.length >= 2) {
        const gradient = context.createLinearGradient(x, y, x, y + height)
        colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
        fill = gradient
      }
    }
    const radius = Math.min(Number.parseFloat(style.borderRadius) || 0, width / 2, height / 2)
    if (fill) {
      context.fillStyle = fill
      context.beginPath()
      context.roundRect(x, y, width, height, radius)
      context.fill()
    }
    if (node.localName === 'svg') {
      const viewBox = node.viewBox.baseVal
      if (viewBox.width && viewBox.height) {
        context.translate(x, y)
        context.scale(width / viewBox.width, height / viewBox.height)
        for (const path of node.querySelectorAll('path')) {
          const d = path.getAttribute('d')
          if (!d) continue
          const pathStyle = getComputedStyle(path)
          const shape = new Path2D(d)
          if (pathStyle.fill !== 'none') {
            context.fillStyle = pathStyle.fill
            context.fill(shape)
          }
          if (pathStyle.stroke !== 'none') {
            context.strokeStyle = pathStyle.stroke
            context.lineWidth = Number.parseFloat(pathStyle.strokeWidth) || 1
            context.stroke(shape)
          }
        }
      }
      context.restore()
      return
    }
    const text = [...node.childNodes]
      .filter((child) => child.nodeType === 3)
      .map((child) => child.textContent)
      .join(' ')
      .trim()
    if (text) {
      const fontSize = Number.parseFloat(style.fontSize) * sy
      context.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`
      context.fillStyle = style.color
      context.textBaseline = 'top'
      context.fillText(text, x, y, width)
    }
    context.restore()
    for (const child of node.children) paint(child, parentOpacity * opacity)
  }
  paint(element)
  canvas.dataset.motionRasterBasis = 'authored-source-layout-primitives-not-screenshot'
  return Promise.resolve(canvas)
}
