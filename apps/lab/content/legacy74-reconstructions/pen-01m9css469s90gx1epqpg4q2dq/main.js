/* global document */
const z = document.querySelector('#z'),
  toggle = document.querySelector('#perspective'),
  depth = document.querySelector('.depth')
function draw() {
  const v = Math.max(-100, Math.min(120, +z.value || 0))
  document
    .querySelectorAll('.card')
    .forEach((card) => (card.style.transform = 'translate3d(0,0,' + v + 'px)'))
  depth.style.perspective = toggle.checked ? '600px' : 'none'
  document.querySelector('output').textContent =
    '같은 Z ' + v + 'px · 오른쪽 perspective ' + (toggle.checked ? '600px' : 'none')
}
z.addEventListener('input', draw)
toggle.addEventListener('change', draw)
document.querySelector('#reset').addEventListener('click', () => {
  z.value = 100
  toggle.checked = true
  draw()
})
draw()
