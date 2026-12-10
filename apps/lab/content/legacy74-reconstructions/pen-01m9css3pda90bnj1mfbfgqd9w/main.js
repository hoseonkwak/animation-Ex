/* global document */
const card = document.querySelector('.mover'),
  out = document.querySelector('output'),
  ids = ['x', 'y', 'z']
function draw() {
  const values = ids.map((id) => {
    const el = document.getElementById(id)
    return Math.max(+el.min, Math.min(+el.max, +el.value || 0))
  })
  card.style.transform = 'translate3d(' + values.map((v) => v + 'px').join(',') + ')'
  out.textContent = 'translate3d(' + values.join('px, ') + 'px)'
}
ids.forEach((id) => document.getElementById(id).addEventListener('input', draw))
document.querySelector('#reset').addEventListener('click', () => {
  ;[40, -20, 100].forEach((v, i) => (document.getElementById(ids[i]).value = v))
  draw()
})
draw()
