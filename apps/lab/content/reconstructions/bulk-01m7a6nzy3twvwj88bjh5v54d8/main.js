// Copyright 2026 Kwak Motion Lab. MIT. Independently authored; no original snippet or image copied.
const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d'),
  poster = document.createElement('canvas')
poster.width = 440
poster.height = 300
const art = poster.getContext('2d'),
  startButton = document.getElementById('scatter'),
  restoreButton = document.getElementById('restore'),
  status = document.querySelector('output')
art.fillStyle = '#e8ddbf'
art.fillRect(0, 0, 440, 300)
art.strokeStyle = '#c9bc99'
art.lineWidth = 2
art.strokeRect(14, 14, 412, 272)
art.save()
art.translate(220, 118)
art.rotate(-0.32)
art.fillStyle = '#497d63'
art.beginPath()
art.moveTo(0, -85)
art.bezierCurveTo(96, -16, 71, 57, 0, 76)
art.bezierCurveTo(-79, 52, -90, -24, 0, -85)
art.fill()
art.strokeStyle = '#d8deae'
art.lineWidth = 4
art.beginPath()
art.moveTo(0, -65)
art.lineTo(0, 91)
for (const y of [-30, 0, 30]) {
  art.moveTo(0, y)
  art.lineTo(33, y - 20)
  art.moveTo(0, y + 8)
  art.lineTo(-32, y - 12)
}
art.stroke()
art.restore()
art.textAlign = 'center'
art.fillStyle = '#244d40'
art.font = '700 28px system-ui,sans-serif'
art.fillText('A LITTLE WIND', 220, 245)
art.font = '12px system-ui,sans-serif'
art.fillStyle = '#607361'
art.fillText('one leaf, many little pieces', 220, 269)
const cells = []
for (let y = 0; y < 300; y += 6)
  for (let x = 0; x < 440; x += 6) {
    const i = cells.length,
      noise = ((i * 7919 + 173) % 1009) / 1009
    cells.push({
      x,
      y,
      w: Math.min(6, 440 - x),
      h: Math.min(6, 300 - y),
      delay: (0.75 * x) / 440 + 0.15 * noise,
      vx: 105 + 150 * noise,
      vy: -135 + (145 * ((i * 31) % 83)) / 83,
      turn: (noise - 0.5) * 4,
    })
  }
const state = {
  phase: 'ready',
  started: 0,
  elapsed: 0,
  frames: 0,
  cycles: 0,
  resets: 0,
  active: 0,
  completed: 0,
  drawn: 0,
}
function start() {
  if (state.phase !== 'ready') return
  state.phase = 'scattering'
  state.started = performance.now()
  state.elapsed = 0
  state.cycles++
  startButton.disabled = true
  status.textContent = '그림 조각이 바람에 흩어지고 있어요.'
}
function restore() {
  state.phase = 'ready'
  state.elapsed = 0
  state.active = 0
  state.resets++
  startButton.disabled = false
  status.textContent = '카드를 다시 모았어요.'
}
canvas.addEventListener('click', start)
canvas.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    start()
  }
})
startButton.addEventListener('click', start)
restoreButton.addEventListener('click', restore)
function draw(now) {
  state.frames++
  ctx.clearRect(0, 0, 640, 480)
  state.drawn = 0
  state.active = 0
  if (state.phase === 'ready') {
    ctx.drawImage(poster, 100, 90)
    state.drawn = cells.length
  } else if (state.phase === 'scattering') {
    state.elapsed = (now - state.started) / 1000
    for (const c of cells) {
      const age = state.elapsed - c.delay,
        u = Math.max(0, Math.min(1, age / 2.1))
      if (u >= 1) continue
      state.drawn++
      if (age > 0) state.active++
      ctx.save()
      ctx.translate(100 + c.x + c.w / 2 + c.vx * u * u, 90 + c.y + c.h / 2 + c.vy * u - 35 * u * u)
      ctx.rotate(c.turn * u)
      ctx.globalAlpha = 1 - u
      ctx.drawImage(poster, c.x, c.y, c.w, c.h, -c.w / 2, -c.h / 2, c.w, c.h)
      ctx.restore()
    }
    if (state.elapsed > 3.1) {
      state.phase = 'empty'
      state.completed++
      state.drawn = 0
      state.active = 0
      ctx.clearRect(0, 0, 640, 480)
      status.textContent = '모두 흩어졌어요. 되돌리기로 다시 확인할 수 있어요.'
    }
  }
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
globalThis.__readScatter = () => ({ state, canvas, poster, cells })
