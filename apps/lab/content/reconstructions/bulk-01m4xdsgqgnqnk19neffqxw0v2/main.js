// Independently authored 2026 Kwak Motion Lab, MIT. Original application code was unavailable.
const canvas = document.querySelector('#ribbons')
const context = canvas.getContext('2d', { alpha: false })
const pauseButton = document.querySelector('#pause')
const paletteButton = document.querySelector('#palette')
const palettes = [
  [185, 305],
  [32, 205],
  [275, 115],
]
let palette = 0
let paused = false
let phase = 0
let previous = performance.now()
let frameCount = 0
let pointerX = 0
let pointerY = 0
let targetX = 0
let targetY = 0
let animationId
function draw() {
  context.fillStyle = '#000'
  context.fillRect(0, 0, 400, 400)
  const [startHue, endHue] = palettes[palette]
  context.save()
  context.translate(200 + pointerX * 25, 200 + pointerY * 25)
  context.globalCompositeOperation = 'screen'
  for (let ribbon = 0; ribbon < 64; ribbon++) {
    const offset = ribbon / 64
    const radius = 82 + Math.sin(offset * Math.PI) * 40
    context.beginPath()
    for (let step = 0; step <= 120; step++) {
      const t = (step / 120) * Math.PI * 2
      const wave = Math.sin(t * 3 + phase + offset * 7) * (18 + pointerX * 10)
      const x = Math.cos(t + phase * 0.13) * (radius + wave)
      const y = Math.sin(t * 2 - phase * 0.17 + offset * 2.2) * (radius * 0.75 + wave * 0.4)
      if (step === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.strokeStyle = `hsla(${startHue + (endHue - startHue) * offset},90%,${45 + offset * 18}%,.26)`
    context.lineWidth = 0.75 + Math.sin(offset * Math.PI) * 0.65
    context.stroke()
  }
  context.restore()
  frameCount++
}
function animate(now) {
  const delta = Math.min((now - previous) / 1000, 0.05)
  previous = now
  if (!paused) {
    phase += delta * 0.65
    pointerX += (targetX - pointerX) * 0.09
    pointerY += (targetY - pointerY) * 0.09
    draw()
  }
  animationId = requestAnimationFrame(animate)
}
canvas.addEventListener('pointermove', (event) => {
  const bounds = canvas.getBoundingClientRect()
  targetX = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2))
  targetY = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2))
})
canvas.addEventListener('pointerleave', () => {
  targetX = 0
  targetY = 0
})
pauseButton.addEventListener('click', () => {
  paused = !paused
  pauseButton.textContent = paused ? '다시 재생' : '일시정지'
  pauseButton.setAttribute('aria-pressed', String(paused))
})
paletteButton.addEventListener('click', () => {
  palette = (palette + 1) % palettes.length
  draw()
})
window.addEventListener('pagehide', () => cancelAnimationFrame(animationId), { once: true })
Object.defineProperty(window, 'motionLabAbstract', {
  value: {
    inspect: () => ({ phase, paused, palette, frameCount, pointerX, pointerY, targetX, targetY }),
  },
})
draw()
animationId = requestAnimationFrame(animate)
