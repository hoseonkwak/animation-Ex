/* global document */
const input = document.querySelector('#offset')
let flat = false
function draw() {
  const offset = Math.max(-40, Math.min(40, +input.value || 0))
  const values = []
  document.querySelectorAll('.deck .card').forEach((c) => {
    const z = (flat ? 0 : +c.dataset.base) + offset
    c.style.transform = 'translate3d(0,0,' + z + 'px)'
    c.querySelector('b').textContent = z + 'px'
    values.push(z)
  })
  document.querySelector('output').textContent =
    'perspective: 800px · Z: ' + values.join(' / ') + 'px'
}
input.addEventListener('input', draw)
document.querySelector('#flatten').addEventListener('click', () => {
  flat = true
  input.value = 0
  draw()
})
document.querySelector('#reset').addEventListener('click', () => {
  flat = false
  input.value = 0
  draw()
})
draw()
