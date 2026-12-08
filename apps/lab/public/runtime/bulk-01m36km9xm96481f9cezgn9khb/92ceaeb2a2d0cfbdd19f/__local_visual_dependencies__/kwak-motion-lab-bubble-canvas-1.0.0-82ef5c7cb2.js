/* Independently authored 2026 Kwak Motion Lab, MIT. Source-specific Canvas2D/vector/value-noise adapter. No p5.js source copied; not a general p5 implementation. */
/* global window, document, innerWidth, innerHeight, performance, requestAnimationFrame, cancelAnimationFrame, setTimeout */
;(() => {
  let canvas,
    context,
    logicalWidth = 0,
    logicalHeight = 0,
    frames,
    started = false,
    frameCount = 0
  let fillEnabled = true,
    strokeEnabled = true,
    fillColor = '#fff',
    strokeColor = '#000'
  let mouseX = 0,
    mouseY = 0,
    previousMouseX = 0,
    previousMouseY = 0
  const begin = performance.now()
  class BubbleVector {
    constructor(x = 0, y = 0) {
      this.x = x
      this.y = y
    }
    copy() {
      return new BubbleVector(this.x, this.y)
    }
    add(v) {
      this.x += v.x
      this.y += v.y
      return this
    }
    mult(value) {
      this.x *= value
      this.y *= value
      return this
    }
    mag() {
      return Math.hypot(this.x, this.y)
    }
    static add(a, b) {
      return new BubbleVector(a.x + b.x, a.y + b.y)
    }
    static sub(a, b) {
      return new BubbleVector(a.x - b.x, a.y - b.y)
    }
  }
  Object.defineProperties(window, {
    windowWidth: { configurable: true, get: () => innerWidth },
    windowHeight: { configurable: true, get: () => innerHeight },
    width: { configurable: true, get: () => logicalWidth },
    height: { configurable: true, get: () => logicalHeight },
    mouseX: { configurable: true, get: () => mouseX },
    mouseY: { configurable: true, get: () => mouseY },
    pmouseX: { configurable: true, get: () => previousMouseX },
    pmouseY: { configurable: true, get: () => previousMouseY },
    frameCount: { configurable: true, get: () => frameCount },
  })
  window.p5 = { Vector: BubbleVector }
  window.createVector = (x, y) => new BubbleVector(x, y)
  window.random = (a, b) => {
    if (Array.isArray(a)) {
      if (!a.length) throw Error('EMPTY_BUBBLE_RANDOM_ARRAY')
      return a[Math.floor(Math.random() * a.length)]
    }
    if (a === undefined) return Math.random()
    if (typeof a !== 'number' || (b !== undefined && typeof b !== 'number'))
      throw Error('UNSUPPORTED_BUBBLE_RANDOM_ARGUMENT')
    return b === undefined ? Math.random() * a : a + Math.random() * (b - a)
  }
  function resize(w, h) {
    logicalWidth = Math.max(1, Math.round(w))
    logicalHeight = Math.max(1, Math.round(h))
    const density = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(logicalWidth * density)
    canvas.height = Math.round(logicalHeight * density)
    canvas.style.width = logicalWidth + 'px'
    canvas.style.height = logicalHeight + 'px'
    canvas.style.display = 'block'
    context.setTransform(density, 0, 0, density, 0, 0)
  }
  window.createCanvas = (w, h) => {
    if (canvas) throw Error('BUBBLE_SINGLE_CANVAS_ONLY')
    canvas = document.createElement('canvas')
    canvas.dataset.renderer = 'independent-bubble-canvas2d'
    context = canvas.getContext('2d')
    document.body.append(canvas)
    resize(w, h)
    return canvas
  }
  window.resizeCanvas = resize
  window.millis = () => performance.now() - begin
  window.background = (r, g = r, b = r, a = 255) => {
    context.save()
    context.fillStyle = `rgba(${r},${g},${b},${a / 255})`
    context.fillRect(0, 0, logicalWidth, logicalHeight)
    context.restore()
  }
  window.noStroke = () => {
    strokeEnabled = false
  }
  window.noFill = () => {
    fillEnabled = false
  }
  window.fill = (color) => {
    if (typeof color !== 'string') throw Error('BUBBLE_FILL_STRING_ONLY')
    fillEnabled = true
    fillColor = color
  }
  window.stroke = (color) => {
    if (typeof color !== 'string') throw Error('BUBBLE_STROKE_STRING_ONLY')
    strokeEnabled = true
    strokeColor = color
  }
  window.ellipse = (x, y, w, h) => {
    if (![x, y, w, h].every(Number.isFinite) || w < 0 || h < 0)
      throw Error('INVALID_BUBBLE_ELLIPSE')
    context.beginPath()
    context.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2)
    if (fillEnabled) {
      context.fillStyle = fillColor
      context.fill()
    }
    if (strokeEnabled) {
      context.lineWidth = 1
      context.strokeStyle = strokeColor
      context.stroke()
    }
  }
  const hash = (value) => {
    let n = Math.imul(value | 0, 0x45d9f3b)
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295
  }
  const valueNoise = (x) => {
    const low = Math.floor(x),
      f = x - low,
      s = f * f * (3 - 2 * f)
    return hash(low) * (1 - s) + hash(low + 1) * s
  }
  window.noise = (x) => {
    if (!Number.isFinite(x)) throw Error('BUBBLE_NOISE_SCALAR_ONLY')
    let n = 0,
      scale = 1,
      amplitude = 0.5
    for (let octave = 0; octave < 4; octave++) {
      n += valueNoise(x * scale + 17.7) * amplitude
      scale *= 2
      amplitude *= 0.5
    }
    return n / 0.9375
  }
  let lastFrame = -Infinity
  function animate(now) {
    if (now - lastFrame >= 1000 / 60 - 0.75) {
      lastFrame = now
      frameCount++
      window.draw()
      previousMouseX = mouseX
      previousMouseY = mouseY
    }
    frames = requestAnimationFrame(animate)
  }
  function start() {
    if (started) return
    started = true
    window.setup()
    frames = requestAnimationFrame(animate)
  }
  if (document.readyState === 'complete') setTimeout(start, 0)
  else window.addEventListener('load', start, { once: true })
  window.addEventListener('mousemove', (event) => {
    mouseX = event.clientX
    mouseY = event.clientY
    if (!event.buttons && typeof window.mouseMoved === 'function') window.mouseMoved(event)
  })
  window.addEventListener('click', (event) => {
    if (event.button === 0 && typeof window.mouseClicked === 'function') window.mouseClicked(event)
  })
  window.addEventListener('resize', () => {
    if (started && typeof window.windowResized === 'function') window.windowResized()
  })
  window.addEventListener('pagehide', () => cancelAnimationFrame(frames), { once: true })
})()
