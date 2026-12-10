/* global document */
const scene = document.querySelector('.sun-scene'),
  sun = document.querySelector('.sun'),
  box = document.querySelector('.sun-box')
scene.addEventListener('pointermove', (e) => {
  const r = scene.getBoundingClientRect(),
    x = e.clientX - r.left,
    y = e.clientY - r.top
  sun.style.left = x + 'px'
  sun.style.top = y + 'px'
  box.style.boxShadow =
    (r.width * 0.5 - x) * 0.15 + 'px ' + (r.height * 0.55 - y) * 0.15 + 'px 20px #0009'
  scene.dataset.light = x.toFixed(1) + ',' + y.toFixed(1)
})
