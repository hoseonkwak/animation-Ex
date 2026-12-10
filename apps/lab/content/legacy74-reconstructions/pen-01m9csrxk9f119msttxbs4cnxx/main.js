/* global document */
const phone = document.querySelector('.phone'),
  shade = document.querySelector('.shade'),
  open = document.querySelector('.open-shade'),
  handle = document.querySelector('.pull-handle')
function reveal(on) {
  shade.dataset.open = String(on)
  shade.setAttribute('aria-hidden', String(!on))
  shade.inert = !on
  open.setAttribute('aria-expanded', String(on))
  phone.dataset.open = String(on)
}
open.addEventListener('click', () => reveal(true))
document.querySelector('.close-shade').addEventListener('click', () => reveal(false))
let start
handle.addEventListener('pointerdown', (e) => {
  start = e.clientY
  handle.setPointerCapture(e.pointerId)
})
handle.addEventListener('pointermove', (e) => {
  if (start !== undefined) {
    const delta = e.clientY - start
    if (delta > 65 || delta < -55) {
      reveal(delta > 0)
      start = undefined
    }
  }
})
handle.addEventListener('pointerup', () => (start = undefined))
handle.addEventListener('pointercancel', () => (start = undefined))
handle.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    reveal(shade.dataset.open !== 'true')
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') reveal(false)
})
