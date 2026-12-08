const overlay = document.querySelector('.canvas-overlay'),
  toggle = document.querySelector('#canvas-toggle'),
  canvas = document.querySelector('canvas'),
  context = canvas.getContext('2d')
function resize() {
  canvas.width = innerWidth
  canvas.height = innerHeight
}
resize()
addEventListener('resize', resize)
const dots = Array.from({ length: 35 }, (_, i) => ({
  x: (i * 97) % 1200,
  y: (i * 83) % 800,
  r: 2 + (i % 4),
}))
function draw(time) {
  context.clearRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#7fbfdf'
  for (const dot of dots) {
    const x = (dot.x + time * 0.012) % canvas.width,
      y = (dot.y + Math.sin(time * 0.001 + dot.x) * 15) % canvas.height
    context.beginPath()
    context.arc(x, y, dot.r, 0, Math.PI * 2)
    context.fill()
  }
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
function open(value) {
  overlay.classList.toggle('open', value)
  toggle.setAttribute('aria-expanded', String(value))
}
toggle.addEventListener('click', () => open(true))
overlay
  .querySelectorAll('button')
  .forEach((button) => button.addEventListener('click', () => open(false)))
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') open(false)
})
