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
function draw(now) {
  const t = (now - start) / 1000
  ctx.fillStyle = '#0b1427'
  ctx.fillRect(0, 0, w, h)
  const cx = w / 2 + Math.sin(t * 0.5) * w * 0.1,
    cy = h / 2 + Math.cos(t * 0.4) * 30
  for (let i = 0; i < 24; i++) {
    const z = (i / 24 + t * 0.18) % 1
    const r = 10 + z * z * Math.max(w, h)
    ctx.beginPath()
    ctx.ellipse(cx, cy, r, r * 0.72, Math.sin(t * 0.2) * 0.3, 0, Math.PI * 2)
    ctx.strokeStyle = 'hsla(' + (200 + i * 5) + ' 70% ' + (30 + z * 40) + '% / ' + z + ')'
    ctx.lineWidth = 1 + z * 4
    ctx.stroke()
  }
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
