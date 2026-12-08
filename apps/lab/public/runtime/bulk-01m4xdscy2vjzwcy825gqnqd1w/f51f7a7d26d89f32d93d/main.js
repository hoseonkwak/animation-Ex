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
const points = Array.from({ length: 38 }, (_, i) => ({
  x: ((i * 127.3) % 1000) / 1000,
  y: ((i * 79.9) % 600) / 600,
  s: (i % 7) + 1,
}))
function draw(now) {
  const t = (now - start) / 1000
  ctx.clearRect(0, 0, w, h)
  const projected = points.map((p, i) => ({
    x: p.x * w + Math.sin(t * 0.3 + i) * 35,
    y: p.y * h + Math.cos(t * 0.4 + i) * 30,
  }))
  for (let i = 0; i < projected.length; i++) {
    const p = projected[i]
    for (let j = i + 1; j < projected.length; j++) {
      const q = projected[j],
        d = Math.hypot(p.x - q.x, p.y - q.y)
      if (d < 110) {
        ctx.strokeStyle = 'rgba(144,181,237,' + 0.4 * (1 - d / 110) + ')'
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(q.x, q.y)
        ctx.stroke()
      }
    }
    ctx.fillStyle = '#a5e4ef'
    ctx.beginPath()
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2)
    ctx.fill()
  }
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
