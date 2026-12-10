/* global document */
const stage = document.querySelector('.scroll-stage'),
  box = document.querySelector('.distance-box')
function draw() {
  const distance = 190 - stage.scrollTop
  box.style.boxShadow =
    '0 ' +
    distance * 0.12 +
    'px ' +
    (15 + Math.abs(distance) * 0.05) +
    'px rgba(70,35,20,' +
    Math.max(0.08, 0.42 - Math.abs(distance) / 900) +
    ')'
  box.dataset.distance = String(distance)
}
stage.addEventListener('scroll', draw)
draw()
