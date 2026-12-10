/* global document */
const compare = document.querySelector('.comparison'),
  input = document.querySelector('input'),
  output = document.querySelector('output')
function set(value) {
  const next = Math.max(0, Math.min(100, value))
  input.value = String(next)
  compare.style.setProperty('--position', next + '%')
  output.value = Math.round(next) + '%'
}
input.addEventListener('input', () => set(Number(input.value)))
let dragging = false
function point(e) {
  const rect = compare.getBoundingClientRect()
  set(((e.clientX - rect.left) / rect.width) * 100)
}
compare.addEventListener('pointerdown', (e) => {
  dragging = true
  compare.setPointerCapture(e.pointerId)
  point(e)
})
compare.addEventListener('pointermove', (e) => {
  if (dragging) point(e)
})
compare.addEventListener('pointerup', () => (dragging = false))
compare.addEventListener('pointercancel', () => (dragging = false))
