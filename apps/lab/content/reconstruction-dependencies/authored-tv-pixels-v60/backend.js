/*
MIT License

Copyright (c) 2026 Kwak Motion Lab

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

*/
/* global window, document, Image, ImageData, innerWidth, innerHeight, requestAnimationFrame, cancelAnimationFrame, setup, draw */
var nativeGlitchRenderer = {
    frames: 0,
    loaded: 0,
    kind: 'independent-native-canvas-pixel-surface',
    sourceCodeCopied: false,
  },
  width = innerWidth,
  height = innerHeight
var nativeTvCanvas,
  nativeTvContext,
  nativeTvFrame,
  pendingTvBackground = 0
function floor(n) {
  return Math.floor(n)
}
function random(a, b) {
  if (b === undefined) {
    b = a === undefined ? 1 : a
    a = 0
  }
  return a + Math.random() * (b - a)
}
function createCanvas(w, h) {
  if (nativeTvCanvas) throw Error('ONLY_ONE_TV_CANVAS')
  nativeTvCanvas = document.createElement('canvas')
  nativeTvCanvas.width = width = w
  nativeTvCanvas.height = height = h
  nativeTvCanvas.style.display = 'block'
  document.body.appendChild(nativeTvCanvas)
  nativeTvContext = nativeTvCanvas.getContext('2d', { willReadFrequently: true })
  background(pendingTvBackground)
  return nativeTvCanvas
}
function background(n) {
  pendingTvBackground = n
  if (!nativeTvContext) return
  nativeTvContext.save()
  nativeTvContext.setTransform(1, 0, 0, 1, 0, 0)
  nativeTvContext.fillStyle = 'rgb(' + n + ',' + n + ',' + n + ')'
  nativeTvContext.fillRect(0, 0, width, height)
  nativeTvContext.restore()
}
function clear() {
  nativeTvContext.save()
  nativeTvContext.setTransform(1, 0, 0, 1, 0, 0)
  nativeTvContext.clearRect(0, 0, width, height)
  nativeTvContext.restore()
}
function push() {
  nativeTvContext.save()
}
function pop() {
  nativeTvContext.restore()
}
function translate(x, y) {
  nativeTvContext.translate(x, y)
}
function image(surface, x, y) {
  if (!(surface instanceof NativeTvPixelSurface)) throw Error('EXPECTED_PIXEL_SURFACE')
  nativeTvContext.drawImage(surface.canvas, x, y)
}
class NativeTvPixelSurface {
  constructor(canvas) {
    this.canvas = canvas
    this.width = canvas.width
    this.height = canvas.height
    this.context = canvas.getContext('2d', { willReadFrequently: true })
    this.pixels = null
  }
  loadPixels() {
    this.pixels = this.context.getImageData(0, 0, this.width, this.height).data
  }
  updatePixels() {
    if (!this.pixels || this.pixels.length !== this.width * this.height * 4)
      throw Error('PIXEL_LENGTH')
    this.context.putImageData(new ImageData(this.pixels, this.width, this.height), 0, 0)
  }
  get(x, y, w, h) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.floor(w))
    canvas.height = Math.max(1, Math.floor(h))
    canvas.getContext('2d').drawImage(this.canvas, x, y, w, h, 0, 0, canvas.width, canvas.height)
    return new NativeTvPixelSurface(canvas)
  }
}
function loadImage(url, callback) {
  const source = new Image()
  source.crossOrigin = 'anonymous'
  source.onload = function () {
    const scale = Math.min(
        1,
        (innerWidth - 32) / source.naturalWidth,
        (innerHeight - 40) / source.naturalHeight,
      ),
      canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.floor(source.naturalWidth * scale))
    canvas.height = Math.max(1, Math.floor(source.naturalHeight * scale))
    canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height)
    nativeGlitchRenderer.loaded++
    callback(new NativeTvPixelSurface(canvas))
  }
  source.onerror = function () {
    throw Error('LOCAL_TV_IMAGE_FAILED')
  }
  source.src = url
}
window.addEventListener('resize', function () {
  if (!nativeTvCanvas) return
  nativeTvCanvas.width = width = innerWidth
  nativeTvCanvas.height = height = innerHeight
})
window.addEventListener(
  'load',
  function () {
    setup()
    function tick() {
      draw()
      nativeGlitchRenderer.frames++
      nativeTvFrame = requestAnimationFrame(tick)
    }
    nativeTvFrame = requestAnimationFrame(tick)
  },
  { once: true },
)
window.addEventListener(
  'pagehide',
  function () {
    cancelAnimationFrame(nativeTvFrame)
  },
  { once: true },
)
