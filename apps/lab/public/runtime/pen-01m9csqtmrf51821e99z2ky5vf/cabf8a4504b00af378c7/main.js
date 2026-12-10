/* global document, window */
const canvas = document.querySelector('canvas'),
  context = canvas.getContext('2d')
const fraction = (value) => value - Math.floor(value)
const stars = Array.from({ length: 210 }, (_, i) => ({
  x: fraction(Math.sin(i * 1337.1 + 1.7) * 21231),
  y: fraction(Math.sin(i * 817.3 + 3.9) * 38127),
  size: 1.8 + fraction(Math.sin(i * 17.1) * 9871) * 2.5,
  layer: i % 3,
}))
let width = 1,
  height = 1,
  positions = [],
  paint = 0
function draw() {
  const scale = window.devicePixelRatio || 1
  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.fillStyle = '#050a13'
  context.fillRect(0, 0, width, height)
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight),
    progress = window.scrollY / max
  positions = stars.map((star) => ({
    x: star.x * width,
    y: (star.y * height + progress * [100, 200, 300][star.layer]) % height,
    layer: star.layer,
  }))
  stars.forEach((star, i) => {
    const point = positions[i]
    context.save()
    context.translate(point.x, point.y)
    context.fillStyle = ['#a8b6d1', '#d8e4f8', '#ffffff'][star.layer]
    context.beginPath()
    for (let corner = 0; corner < 10; corner++) {
      const radius = corner % 2 ? star.size * 0.42 : star.size,
        angle = (corner * Math.PI) / 5 - Math.PI / 2
      const x = Math.cos(angle) * radius,
        y = Math.sin(angle) * radius
      if (corner === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.closePath()
    context.fill()
    context.restore()
  })
  canvas.dataset.paint = String(++paint)
}
function resize() {
  width = window.innerWidth
  height = window.innerHeight
  canvas.width = Math.round(width * (window.devicePixelRatio || 1))
  canvas.height = Math.round(height * (window.devicePixelRatio || 1))
  draw()
}
window.addEventListener('resize', resize)
window.addEventListener('scroll', draw, { passive: true })
resize()
Object.defineProperty(window, '__legacy74Stars', {
  value: () =>
    Object.freeze({
      scrollY: window.scrollY,
      paint,
      positions: Object.freeze(positions.slice(0, 3).map((point) => Object.freeze({ ...point }))),
    }),
  writable: false,
  configurable: false,
})
