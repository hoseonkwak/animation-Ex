// Own analytic smoke/density sprites; no video/image/recording used.
const smokeCanvas = document.getElementById('smokeCanvas'),
  smokeCtx = smokeCanvas.getContext('2d'),
  density = document.createElement('canvas'),
  densityCtx = density.getContext('2d'),
  sprite = document.createElement('canvas')
sprite.width = sprite.height = 128
const spriteCtx = sprite.getContext('2d'),
  radial = spriteCtx.createRadialGradient(64, 64, 0, 64, 64, 64)
radial.addColorStop(0, 'rgba(255,255,255,.8)')
radial.addColorStop(0.35, 'rgba(255,255,255,.45)')
radial.addColorStop(0.7, 'rgba(255,255,255,.1)')
radial.addColorStop(1, 'rgba(255,255,255,0)')
spriteCtx.fillStyle = radial
spriteCtx.fillRect(0, 0, 128, 128)
const smokeState = { time: 0, frames: 0, pool: 96, births: 0, tint: [247, 206, 224], particles: [] }
let smokeWidth = 1,
  smokeHeight = 1,
  smokeScale = 1,
  smokePrevious = 0
const smokeSeeds = Array.from({ length: 96 }, (_, i) => ({
  id: i,
  life: 6 + ((i % 17) / 17) * 4,
  phase: i * 1.618,
  offset: (i / 96) * (6 + ((i % 17) / 17) * 4),
  lastU: null,
}))
function resizeCodeSmoke() {
  const box = smokeCanvas.getBoundingClientRect()
  smokeWidth = box.width
  smokeHeight = box.height
  smokeScale = Math.min(devicePixelRatio || 1, 2)
  smokeCanvas.width = density.width = Math.round(smokeWidth * smokeScale)
  smokeCanvas.height = density.height = Math.round(smokeHeight * smokeScale)
}
function drawCodeSmoke(now) {
  const delta = smokePrevious ? Math.min(0.05, (now - smokePrevious) / 1000) : 0
  smokePrevious = now
  smokeState.time += delta
  smokeState.frames++
  densityCtx.setTransform(smokeScale, 0, 0, smokeScale, 0, 0)
  densityCtx.clearRect(0, 0, smokeWidth, smokeHeight)
  const observations = []
  for (const p of smokeSeeds) {
    const u = ((smokeState.time + p.offset) % p.life) / p.life
    if (p.lastU !== null && u < p.lastU) smokeState.births++
    p.lastU = u
    const curl =
        Math.sin(u * 10 - smokeState.time * 0.7) * 0.12 * u +
        Math.sin(u * 19 + smokeState.time * 0.4) * 0.035 * u +
        Math.sin(p.phase) * 0.006,
      x = smokeWidth * (0.5 + curl),
      y = smokeHeight * (0.95 - 0.82 * u),
      radius =
        smokeHeight *
        (0.035 + 0.16 * u) *
        (1 + 0.2 * Math.sin(u * 15 - smokeState.time + p.phase * 0.08)),
      alpha =
        Math.sin((Math.min(1, u * 8) * Math.PI) / 2) *
        (1 - u) *
        (1 - u) *
        0.4 *
        (0.65 + 0.35 * Math.sin(u * 18 - smokeState.time * 0.9) ** 2)
    densityCtx.globalAlpha = alpha
    densityCtx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2)
    densityCtx.drawImage(
      sprite,
      x - radius * 0.6 + Math.sin(p.phase) * radius * 0.3,
      y - radius * 0.65,
      radius * 1.4,
      radius * 1.3,
    )
    observations.push({ id: p.id, u, x, y, radius, alpha, life: p.life })
  }
  densityCtx.globalAlpha = 1
  const rgb = (getComputedStyle(document.getElementById('color')).fill.match(/[\d.]+/g) || [])
    .slice(0, 3)
    .map(Number)
  if (rgb.length !== 3 || rgb.some((v) => !Number.isFinite(v)))
    throw Error('Invalid smoke control RGB')
  const tint = rgb.map((v) => Math.round(255 * 0.75 + v * 0.25))
  smokeState.tint = tint
  densityCtx.globalCompositeOperation = 'source-in'
  densityCtx.fillStyle = `rgb(${tint.join(',')})`
  densityCtx.fillRect(0, 0, smokeWidth, smokeHeight)
  densityCtx.globalCompositeOperation = 'source-over'
  smokeCtx.setTransform(1, 0, 0, 1, 0, 0)
  smokeCtx.clearRect(0, 0, smokeCanvas.width, smokeCanvas.height)
  smokeCtx.drawImage(density, 0, 0)
  smokeState.particles = observations
  requestAnimationFrame(drawCodeSmoke)
}
window.addEventListener('resize', resizeCodeSmoke)
resizeCodeSmoke()
requestAnimationFrame(drawCodeSmoke)
globalThis.__readCodeSmoke = () => ({
  state: smokeState,
  width: smokeWidth,
  height: smokeHeight,
  seeds: smokeSeeds,
  visualControl,
  colorAnimTween,
  bounceTween,
})

function setCodeSmokeAngle(degrees) {
  gsap.set(controlPathSVG, { rotation: degrees })
  visualControl.draggable[0].update()
  colorAnimTween.progress(Math.abs(degrees / 360) % 1)
  controlPathSVG.setAttribute(
    'aria-valuenow',
    String(Math.round((Math.abs(degrees / 360) % 1) * 100)),
  )
  bounceTween.restart()
}
controlPathSVG.setAttribute('tabindex', '0')
controlPathSVG.setAttribute('role', 'slider')
controlPathSVG.setAttribute('aria-valuemin', '0')
controlPathSVG.setAttribute('aria-valuemax', '100')
controlPathSVG.setAttribute('aria-valuenow', '0')
controlPathSVG.setAttribute('aria-label', '분홍과 파랑을 순환하는 색상 노브')
controlPathSVG.addEventListener('keydown', (event) => {
  const angle = visualControl.draggable[0].rotation
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    setCodeSmokeAngle(angle + 15)
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    setCodeSmokeAngle(angle - 15)
  }
  if (event.key === 'Home') {
    event.preventDefault()
    setCodeSmokeAngle(0)
  }
})
document.getElementById('reset-smoke').addEventListener('click', () => setCodeSmokeAngle(0))
