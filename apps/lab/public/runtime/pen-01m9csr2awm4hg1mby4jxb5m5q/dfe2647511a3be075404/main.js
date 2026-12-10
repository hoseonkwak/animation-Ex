/* global document */
const scene = document.querySelector('.pointer-css')
scene.addEventListener('pointermove', (e) => {
  const r = scene.getBoundingClientRect(),
    x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)),
    y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100))
  scene.style.setProperty('--x', x.toFixed(1) + '%')
  scene.style.setProperty('--y', y.toFixed(1) + '%')
  scene.querySelector('output').value = 'x: ' + x.toFixed(0) + '% · y: ' + y.toFixed(0) + '%'
})
