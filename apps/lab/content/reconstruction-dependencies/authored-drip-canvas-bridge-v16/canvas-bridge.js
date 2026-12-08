// Independently authored 2026 Kwak Motion Lab, MIT. No p5.js implementation source copied.
export function installPaintDripCanvasBridge() {
  let canvas
  let context
  let frameCount = 0
  let lineWidth = 1
  let strokeColor = '#000'
  let pathOpen = false
  let fillEnabled = true
  let frames
  const measure = () => ({ width: innerWidth, height: innerHeight })
  Object.defineProperties(window, {
    windowWidth: { get: () => innerWidth },
    windowHeight: { get: () => innerHeight },
    width: { get: () => canvas?.width || innerWidth },
    height: { get: () => canvas?.height || innerHeight },
    frameCount: { get: () => frameCount },
  })
  function resize(width, height) {
    canvas.width = Math.max(1, Math.round(width))
    canvas.height = Math.max(1, Math.round(height))
    canvas.style.width = '100vw'
    canvas.style.height = '100vh'
    canvas.style.display = 'block'
    context.lineWidth = lineWidth
    context.strokeStyle = strokeColor
  }
  window.createCanvas = (width, height) => {
    canvas = document.createElement('canvas')
    canvas.dataset.renderer = 'independent-paint-drip-canvas2d'
    context = canvas.getContext('2d')
    document.body.append(canvas)
    resize(width, height)
    return canvas
  }
  window.resizeCanvas = resize
  window.noFill = () => {
    fillEnabled = false
  }
  window.strokeWeight = (value) => {
    lineWidth = value
    context.lineWidth = value
  }
  window.background = (value) => {
    context.save()
    context.fillStyle = value
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.restore()
  }
  window.stroke = (gray, alpha = 255) => {
    strokeColor = `rgba(${gray},${gray},${gray},${alpha / 255})`
    context.strokeStyle = strokeColor
  }
  window.beginShape = () => {
    context.beginPath()
    pathOpen = false
  }
  window.vertex = (x, y) => {
    if (pathOpen) context.lineTo(x, y)
    else {
      context.moveTo(x, y)
      pathOpen = true
    }
  }
  window.endShape = () => {
    if (fillEnabled) context.fill()
    context.stroke()
  }
  const hash = (value) => {
    let n = Math.imul(value | 0, 0x45d9f3b)
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295
  }
  const valueNoise = (x) => {
    const low = Math.floor(x),
      fraction = x - low,
      smooth = fraction * fraction * (3 - 2 * fraction)
    return hash(low) * (1 - smooth) + hash(low + 1) * smooth
  }
  window.noise = (x) => {
    let value = 0,
      scale = 1,
      amplitude = 0.5
    for (let octave = 0; octave < 4; octave++) {
      value += valueNoise(x * scale + 17.7) * amplitude
      scale *= 2
      amplitude *= 0.5
    }
    return value / 0.9375
  }
  function animate() {
    frameCount++
    window.draw()
    frames = requestAnimationFrame(animate)
  }
  const start = () => {
    window.setup()
    frames = requestAnimationFrame(animate)
  }
  if (document.readyState === 'complete') queueMicrotask(start)
  else window.addEventListener('load', start, { once: true })
  window.addEventListener('resize', () => window.windowResized())
  window.addEventListener('pagehide', () => cancelAnimationFrame(frames), { once: true })
  return {
    inspect: () => ({
      frameCount,
      lineWidth,
      strokeColor,
      viewport: measure(),
      canvasWidth: canvas?.width,
      canvasHeight: canvas?.height,
    }),
  }
}
