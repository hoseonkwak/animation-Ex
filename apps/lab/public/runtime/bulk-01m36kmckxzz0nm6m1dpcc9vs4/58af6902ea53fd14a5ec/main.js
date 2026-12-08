/* Independent reconstruction by Kwak Motion Lab; no original Lottie data or app code copied. */
const portrait = document.getElementById('portrait'),
  head = document.getElementById('head-turn'),
  features = document.getElementById('features'),
  pupils = [...document.querySelectorAll('.pupil,.glint')],
  button = document.getElementById('blink')
let desiredX = 0,
  desiredY = 0,
  currentX = 0,
  currentY = 0,
  blinking = false,
  blinkTimer,
  request
const clamp = (n) => Math.max(-1, Math.min(1, n))
const look = (x, y) => {
  desiredX = clamp((x / window.innerWidth - 0.5) * 2)
  desiredY = clamp((y / window.innerHeight - 0.5) * 2)
}
window.addEventListener('pointermove', (event) => look(event.clientX, event.clientY))
const blink = () => {
  if (blinking) return
  blinking = true
  portrait.classList.add('is-blinking')
  blinkTimer = setTimeout(() => {
    portrait.classList.remove('is-blinking')
    blinking = false
  }, 370)
}
portrait.addEventListener('pointerdown', (event) => {
  look(event.clientX, event.clientY)
  blink()
})
button.addEventListener('click', blink)
const idle = setInterval(blink, 4500)
const render = () => {
  currentX += (desiredX - currentX) * 0.12
  currentY += (desiredY - currentY) * 0.12
  head.setAttribute(
    'transform',
    `translate(${currentX * 9} ${currentY * 5}) rotate(${currentX * 5} 150 210)`,
  )
  features.setAttribute('transform', `translate(${currentX * 9} ${currentY * 5})`)
  for (const pupil of pupils)
    pupil.setAttribute('transform', `translate(${currentX * 6} ${currentY * 4})`)
  request = requestAnimationFrame(render)
}
request = requestAnimationFrame(render)
window.addEventListener(
  'pagehide',
  () => {
    clearInterval(idle)
    clearTimeout(blinkTimer)
    cancelAnimationFrame(request)
  },
  { once: true },
)
