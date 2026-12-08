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
const flakes = Array.from({ length: 100 }, (_, i) => ({
  x: ((i * 137.5) % 1000) / 1000,
  y: (i * 67) % 360,
  r: 1 + (i % 4),
  s: 15 + (i % 27),
}))
function draw(now) {
  const t = (now - start) / 1000
  ctx.clearRect(0, 0, w, h)
  for (const f of flakes) {
    const x = ((f.x * w + Math.sin(t * 0.7 + f.x * 10) * 42 + t * 25) % (w + 30)) - 15,
      y = ((f.y + t * f.s) % (h + 10)) - 5
    ctx.beginPath()
    ctx.fillStyle = '#edf6ffbb'
    ctx.arc(x, y, f.r, 0, Math.PI * 2)
    ctx.fill()
  }
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
