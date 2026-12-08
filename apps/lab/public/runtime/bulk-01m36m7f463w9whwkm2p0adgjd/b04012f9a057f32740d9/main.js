/* Independent Santa illustration and motion by Kwak Motion Lab; no original Lottie data/app copied. */
const scene = document.getElementById('santa-scene'),
  hand = document.getElementById('wave-hand'),
  bell = document.getElementById('bell'),
  sign = document.getElementById('stop-sign'),
  halo = document.getElementById('halo'),
  button = document.getElementById('call-santa'),
  snow = document.getElementById('snow')
let callUntil = 0,
  request
let seed = 8221
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
const flakes = Array.from({ length: 26 }, () => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle'),
    x = 70 + random() * 460,
    y = random() * 490,
    speed = 13 + random() * 18
  el.setAttribute('r', 1.6 + random() * 2.4)
  snow.appendChild(el)
  return { el, x, y, speed }
})
button.addEventListener('click', () => {
  callUntil = performance.now() + 3000
})
const frame = (now) => {
  const t = now / 1000,
    calling = now < callUntil,
    handAngle = calling ? Math.sin(t * 10) * 23 - 7 : Math.sin(t * 1.5) * 3,
    bellAngle = calling ? Math.sin(t * 15) * 28 : Math.sin(t * 1.5) * 4
  hand.setAttribute('transform', `rotate(${handAngle} 375 310)`)
  bell.setAttribute('transform', `rotate(${bellAngle} 483 198)`)
  sign.setAttribute(
    'transform',
    `rotate(${Math.sin(t * (calling ? 8 : 1.1)) * (calling ? 2.8 : 0.8)} 300 422)`,
  )
  document
    .getElementById('santa-body')
    .setAttribute('transform', `translate(0 ${Math.sin(t * 1.8) * 1.2})`)
  document
    .getElementById('santa-head')
    .setAttribute('transform', `rotate(${Math.sin(t * 1.2) * (calling ? 2 : 1)} 300 260)`)
  halo.setAttribute('opacity', calling ? 0.12 + 0.12 * Math.pow(Math.sin(t * 5), 2) : 0)
  scene.setAttribute('data-calling', String(calling))
  scene.setAttribute('data-hand-angle', String(handAngle))
  scene.setAttribute('data-bell-angle', String(bellAngle))
  for (const f of flakes) {
    f.el.setAttribute('cx', f.x + Math.sin(t + f.y) * 8)
    f.el.setAttribute('cy', 60 + ((f.y + t * f.speed) % 470))
  }
  button.textContent = calling ? '산타가 손을 흔들어요' : '산타를 불러요'
  request = requestAnimationFrame(frame)
}
request = requestAnimationFrame(frame)
window.addEventListener('pagehide', () => cancelAnimationFrame(request), { once: true })
