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
let lane = 0
const set = (d) => {
  lane = Math.max(-1, Math.min(1, lane + d))
  canvas.dataset.lane = lane
}
document.querySelector('#left').onclick = () => set(-1)
document.querySelector('#right').onclick = () => set(1)
function draw(now) {
  const t = (now - start) / 1000
  ctx.fillStyle = '#17233f'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#554c7c'
  ctx.beginPath()
  ctx.moveTo(0, 180)
  ctx.lineTo(w * 0.4, 110)
  ctx.lineTo(w, 170)
  ctx.lineTo(w, 220)
  ctx.lineTo(0, 220)
  ctx.fill()
  ctx.fillStyle = '#243c39'
  ctx.fillRect(0, 190, w, 170)
  ctx.fillStyle = '#44485c'
  ctx.beginPath()
  ctx.moveTo(w * 0.44, 155)
  ctx.lineTo(w * 0.56, 155)
  ctx.lineTo(w * 0.95, h)
  ctx.lineTo(w * 0.05, h)
  ctx.fill()
  for (let i = 0; i < 12; i++) {
    const p = (i / 12 + t * 0.6) % 1
    const y = 155 + p * p * 210
    ctx.fillStyle = '#f8e9a5'
    ctx.fillRect(w * 0.5 - p * 3, y, 2 + p * 5, 3 + p * 12)
  }
  const x = w * 0.5 + lane * w * 0.22
  ctx.fillStyle = '#ff6689'
  ctx.fillRect(x - 23, 280, 46, 62)
  ctx.fillStyle = '#b6e6ff'
  ctx.fillRect(x - 16, 289, 32, 18)
  ctx.fillStyle = '#0a1322'
  ctx.fillRect(x - 27, 292, 7, 35)
  ctx.fillRect(x + 20, 292, 7, 35)
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
