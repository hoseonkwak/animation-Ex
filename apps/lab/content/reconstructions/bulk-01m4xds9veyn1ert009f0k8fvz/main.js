const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d')
let w = 0,
  h = 360
function resize() {
  w = canvas.clientWidth
  canvas.width = Math.round(w * devicePixelRatio)
  canvas.height = Math.round(h * devicePixelRatio)
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
}
resize()
addEventListener('resize', resize)
let start = performance.now()
function heart(x, y, s) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.beginPath()
  ctx.moveTo(0, 3)
  ctx.bezierCurveTo(-16, -8, -24, 12, 0, 27)
  ctx.bezierCurveTo(24, 12, 16, -8, 0, 3)
  ctx.fill()
  ctx.restore()
}
function draw(now) {
  const t = (now - start) / 1000
  ctx.clearRect(0, 0, w, h)
  for (let i = 0; i < 28; i++) {
    const x = (((i * 83) % 1000) / 1000) * w + Math.sin(t + i) * 18,
      y = h - ((i * 47 + t * (15 + (i % 5) * 3)) % (h + 50))
    ctx.fillStyle = 'hsla(' + (320 + (i % 4) * 12) + ' 80% 75% / .6)'
    heart(x, y, 0.25 + (i % 4) * 0.17)
  }
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
