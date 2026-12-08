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
const text = 'MOTION'
function draw(now) {
  const t = (now - start) / 1000
  ctx.clearRect(0, 0, w, h)
  const size = Math.min(90, w / 7)
  ctx.font = '900 ' + size + 'px system-ui'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < text.length; i++) {
    const x = w / 2 + (i - 2.5) * size * 0.7,
      y = h / 2 + Math.sin(t * 2 + i * 0.6) * 30
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(Math.sin(t + i) * 0.08)
    ctx.fillStyle = 'hsl(' + (180 + i * 19 + Math.sin(t) * 20) + ' 65% 75%)'
    ctx.fillText(text[i], 0, 0)
    ctx.restore()
  }
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
