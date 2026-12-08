/* Independent Canvas2D support for the observed Circle of Lights source.
 * This is not p5.js and does not claim the rest of the p5 API.
 * Copyright (c) 2026 Kwak Motion Lab
 * SPDX-License-Identifier: MIT
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
 * of the Software, and to permit persons to whom the Software is furnished to do
 * so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
/* global window, document */
export function installCircleLightsCanvasBridge() {
  const state = {
    width: 0,
    height: 0,
    x: 0,
    y: 0,
    touches: [],
    frames: 0,
    stroke: true,
    blend: 'source-over',
  }
  let canvas,
    context,
    animation,
    active = true
  const resize = (width, height) => {
    if (!(width > 0 && height > 0)) throw new Error('CIRCLE_CANVAS_DIMENSIONS_REQUIRED')
    state.width = width
    state.height = height
    const density = window.devicePixelRatio || 1
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    canvas.style.width = width + 'px'
    canvas.style.height = height + 'px'
    context.setTransform(density, 0, 0, density, 0, 0)
    context.globalCompositeOperation = state.blend
  }
  const create = (width, height) => {
    if (canvas) throw new Error('CIRCLE_CANVAS_ALREADY_CREATED')
    canvas = document.createElement('canvas')
    canvas.className = 'motion-lab-circle-canvas'
    canvas.style.display = 'block'
    document.body.appendChild(canvas)
    context = canvas.getContext('2d')
    if (!context) throw new Error('CIRCLE_CANVAS_CONTEXT_REQUIRED')
    resize(width, height)
    return canvas
  }
  const position = (point) => {
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((point.clientX - rect.x) * state.width) / rect.width,
      y: ((point.clientY - rect.y) * state.height) / rect.height,
    }
  }
  const random = (first, last) => {
    if (Array.isArray(first)) return first[Math.floor(Math.random() * first.length)]
    if (last === undefined) return Math.random() * first
    return first + Math.random() * (last - first)
  }
  Object.assign(window, {
    TWO_PI: Math.PI * 2,
    SCREEN: 'screen',
    cos: Math.cos,
    sin: Math.sin,
    floor: Math.floor,
    random,
    pow: Math.pow,
    min: Math.min,
    atan2: Math.atan2,
    abs: Math.abs,
    createCanvas: create,
    resizeCanvas: resize,
    noStroke() {
      state.stroke = false
    },
    blendMode(mode) {
      if (mode !== 'screen' && mode !== 'source-over')
        throw new Error('UNSUPPORTED_CIRCLE_BLEND_MODE')
      state.blend = mode
      context.globalCompositeOperation = mode
    },
    fill(color) {
      context.fillStyle = color
    },
    circle(x, y, diameter) {
      context.beginPath()
      context.arc(x, y, diameter / 2, 0, Math.PI * 2)
      context.fill()
      if (state.stroke) context.stroke()
    },
    clear() {
      context.save()
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.restore()
    },
  })
  for (const [name, getter] of Object.entries({
    width: () => state.width,
    height: () => state.height,
    windowWidth: () => window.innerWidth,
    windowHeight: () => window.innerHeight,
    mouseX: () => state.x,
    mouseY: () => state.y,
    touches: () => state.touches,
  })) {
    Object.defineProperty(window, name, { configurable: true, get: getter })
  }
  window.addEventListener('mousemove', (event) => {
    if (!canvas) return
    const point = position(event)
    state.x = point.x
    state.y = point.y
    window.mouseMoved?.()
  })
  window.addEventListener(
    'touchmove',
    (event) => {
      if (!canvas) return
      state.touches = [...event.touches].map(position)
      window.touchMoved?.()
    },
    { passive: true },
  )
  window.addEventListener('resize', () => window.windowResized?.())
  window.addEventListener(
    'load',
    () => {
      if (typeof window.setup !== 'function' || typeof window.draw !== 'function')
        throw new Error('CIRCLE_SOURCE_CALLBACKS_REQUIRED')
      window.setup()
      const tick = () => {
        if (!active) return
        window.draw()
        ++state.frames
        animation = window.requestAnimationFrame(tick)
      }
      animation = window.requestAnimationFrame(tick)
    },
    { once: true },
  )
  window.addEventListener(
    'pagehide',
    () => {
      active = false
      window.cancelAnimationFrame(animation)
    },
    { once: true },
  )
  return {
    get canvas() {
      return canvas
    },
    get context() {
      return context
    },
    get frames() {
      return state.frames
    },
  }
}
