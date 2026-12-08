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
let score = 0
let cubes = []
function seed() {
  score = 0
  document.querySelector('#score').textContent = score
  cubes = Array.from({ length: 6 }, (_, i) => ({
    x: ((i + 0.5) * w) / 6,
    y: 120 + (i % 2) * 85,
    vy: -0.6 - i * 0.06,
    size: 30,
    cut: false,
    hue: 180 + i * 27,
  }))
}
seed()
document.querySelector('#reset').onclick = seed
function cut(e) {
  const r = canvas.getBoundingClientRect(),
    x = e.clientX - r.left,
    y = e.clientY - r.top
  for (const cube of cubes)
    if (!cube.cut && Math.hypot(x - cube.x, y - cube.y) < cube.size * 1.6) {
      cube.cut = true
      score++
      document.querySelector('#score').textContent = score
      canvas.dataset.score = score
    }
}
canvas.addEventListener('pointermove', cut)
canvas.addEventListener('pointerdown', cut)
function draw(now) {
  ctx.clearRect(0, 0, w, h)
  for (const cube of cubes) {
    cube.y += cube.vy
    if (cube.y < 35 || cube.y > h - 35) cube.vy *= -1
    ctx.save()
    ctx.translate(cube.x, cube.y)
    ctx.rotate(Math.sin(now / 900 + cube.x) * 0.3)
    ctx.fillStyle = 'hsl(' + cube.hue + ' 75% 65%)'
    if (!cube.cut) {
      ctx.fillRect(-cube.size / 2, -cube.size / 2, cube.size, cube.size)
      ctx.fillStyle = '#ffffff66'
      ctx.beginPath()
      ctx.moveTo(-15, -15)
      ctx.lineTo(-7, -25)
      ctx.lineTo(23, -25)
      ctx.lineTo(15, -15)
      ctx.fill()
      ctx.fillStyle = '#0004'
      ctx.fillRect(15, -15, 8, 30)
    } else {
      ctx.fillRect(-30, -12, 14, 24)
      ctx.fillRect(16, 0, 14, 24)
    }
    ctx.restore()
  }
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
