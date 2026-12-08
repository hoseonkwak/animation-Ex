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
  ctx.fillStyle = '#17223d'
  ctx.fillRect(0, 0, w, h)
  for (let j = 0; j < 7; j++) {
    ctx.beginPath()
    for (let x = 0; x <= w; x += 10) {
      const y = h * 0.5 + Math.sin((x / w) * 5 + t + j * 0.5) * 45 + j * 19
      if (!x) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = 'hsla(' + (170 + j * 17) + ' 65% 66% / .65)'
    ctx.lineWidth = 13
    ctx.stroke()
  }
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
