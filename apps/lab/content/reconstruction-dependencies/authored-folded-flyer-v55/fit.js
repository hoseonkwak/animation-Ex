/*
MIT License

Copyright (c) 2026 Kwak Motion Lab

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Independent adaptive framing; original flyer geometry remains in acquired source.
*/
var flyerViewportFit = { scale: 1, x: 0, y: 0 },
  flyerFitRequest
function fitFoldedFlyerViewport() {
  var viewport = document.querySelector('.flyer-viewport'),
    pages = Array.from(document.querySelectorAll('.flyer__page'))
  if (pages.length !== 8) throw new Error('EXPECTED_EIGHT_FLYER_PAGES')
  var rects = pages.map(function (page) {
      return page.getBoundingClientRect()
    }),
    left = Math.min.apply(
      null,
      rects.map(function (r) {
        return r.left
      }),
    ),
    right = Math.max.apply(
      null,
      rects.map(function (r) {
        return r.right
      }),
    ),
    top = Math.min.apply(
      null,
      rects.map(function (r) {
        return r.top
      }),
    ),
    bottom = Math.max.apply(
      null,
      rects.map(function (r) {
        return r.bottom
      }),
    )
  var old = flyerViewportFit,
    zoomFactor = Math.max(0.25, zoom.current),
    width = (right - left) / old.scale,
    height = (bottom - top) / old.scale,
    centerX = ((left + right) / 2 - old.x) / old.scale,
    centerY = ((top + bottom) / 2 - old.y) / old.scale
  if (width > 0 && height > 0 && [width, height, centerX, centerY].every(Number.isFinite)) {
    var scale = Math.min(
        1,
        ((innerWidth - 32) * zoomFactor) / width,
        ((innerHeight - 110) * zoomFactor) / height,
      ),
      x = innerWidth / 2 - centerX * scale,
      y = (innerHeight - 45) / 2 - centerY * scale
    viewport.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'
    flyerViewportFit = { scale: scale, x: x, y: y }
  }
  flyerFitRequest = requestAnimationFrame(fitFoldedFlyerViewport)
}
flyerFitRequest = requestAnimationFrame(fitFoldedFlyerViewport)
window.addEventListener(
  'pagehide',
  function () {
    cancelAnimationFrame(flyerFitRequest)
  },
  { once: true },
)
