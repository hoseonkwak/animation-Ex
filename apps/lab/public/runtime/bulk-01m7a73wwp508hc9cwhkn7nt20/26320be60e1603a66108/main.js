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
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = '#101b2e'
  ctx.fillRect(0, 0, w, h)
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(w * 0.5, h * 0.5, w * 0.27, h * 0.43, 0, 0, Math.PI * 2)
  ctx.clip()
  const gradient = ctx.createLinearGradient(0, 0, w, h)
  gradient.addColorStop(0, '#e7a4be')
  gradient.addColorStop(1, '#4b72b8')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'screen'
  for (let i = 0; i < 16; i++) {
    const x = ((i / 16) * w + t * 22) % w
    ctx.fillStyle = 'hsl(' + (180 + i * 9) + ' 70% 45%)'
    ctx.beginPath()
    ctx.moveTo(x - 80, h)
    ctx.lineTo(x, 100 + Math.sin(i) * 40)
    ctx.lineTo(x + 100, h)
    ctx.fill()
  }
  ctx.restore()
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
