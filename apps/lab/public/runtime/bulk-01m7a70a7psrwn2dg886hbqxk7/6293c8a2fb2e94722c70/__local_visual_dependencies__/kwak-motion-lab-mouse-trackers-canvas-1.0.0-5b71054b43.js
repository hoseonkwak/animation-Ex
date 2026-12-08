/* Independent Canvas2D/vector backend for the twenty-mover example. Copyright (c) 2026 Kwak Motion Lab. MIT. No p5 implementation copied. */
/* global window, document, requestAnimationFrame, cancelAnimationFrame, queueMicrotask */
;(() => {
  class Vector {
    constructor(x = 0, y = 0) {
      this.x = x
      this.y = y
    }
    add(vector) {
      this.x += vector.x
      this.y += vector.y
      return this
    }
    setMag(magnitude) {
      const length = Math.hypot(this.x, this.y)
      if (length) {
        this.x *= magnitude / length
        this.y *= magnitude / length
      }
      return this
    }
    limit(maximum) {
      if (Math.hypot(this.x, this.y) > maximum) this.setMag(maximum)
      return this
    }
    static sub(a, b) {
      return new Vector(a.x - b.x, a.y - b.y)
    }
  }
  let canvas,
    context,
    request = 0,
    strokeEnabled = true
  const styles = []
  window.p5 = { Vector }
  window.createVector = (x = 0, y = 0) => new Vector(x, y)
  window.random = (a, b) =>
    Array.isArray(a)
      ? a[Math.floor(Math.random() * a.length)]
      : b === undefined
        ? Math.random() * a
        : a + Math.random() * (b - a)
  window.color = (value) => value
  window.atan2 = Math.atan2
  window.mouseX = window.mouseY = 0
  window.createCanvas = (width, height) => {
    if (canvas) throw new Error('TRACKER_CANVAS_ALREADY_EXISTS')
    canvas = document.createElement('canvas')
    canvas.style.cssText = 'display:block;width:100vw;height:100vh'
    canvas.setAttribute('aria-label', '포인터를 따라 움직이는 스무 개의 색상 막대')
    document.body.appendChild(canvas)
    context = canvas.getContext('2d')
    window.resizeCanvas(width, height)
    return canvas
  }
  window.resizeCanvas = (width, height) => {
    if (!canvas) throw new Error('TRACKER_CANVAS_NOT_CREATED')
    canvas.width = window.width = width
    canvas.height = window.height = height
    context.fillStyle = '#ffffff'
  }
  window.background = (gray) => {
    context.save()
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.fillStyle = `rgb(${gray},${gray},${gray})`
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.restore()
  }
  window.push = () => {
    context.save()
    styles.push(strokeEnabled)
  }
  window.pop = () => {
    context.restore()
    strokeEnabled = styles.pop()
  }
  window.translate = (x, y) => context.translate(x, y)
  window.rotate = (angle) => context.rotate(angle)
  window.noStroke = () => {
    strokeEnabled = false
  }
  window.fill = (value) => {
    context.fillStyle = value
  }
  window.rect = (x, y, width, height) => {
    context.fillRect(x, y, width, height)
    if (strokeEnabled) context.strokeRect(x, y, width, height)
  }
  window.addEventListener('mousemove', (event) => {
    window.mouseX = event.clientX
    window.mouseY = event.clientY
  })
  window.addEventListener('resize', () => window.windowResized?.())
  const start = () => {
    if (typeof window.setup !== 'function' || typeof window.draw !== 'function')
      throw new Error('TRACKER_SOURCE_LIFECYCLE_MISSING')
    window.setup()
    const frame = () => {
      window.draw()
      request = requestAnimationFrame(frame)
    }
    request = requestAnimationFrame(frame)
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', start, { once: true })
  else queueMicrotask(start)
  window.addEventListener('pagehide', () => cancelAnimationFrame(request), { once: true })
})()
