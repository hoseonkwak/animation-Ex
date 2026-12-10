/* global document */
const stage = document.querySelector('.scroll-stage'),
  box = document.querySelector('.direction-box')
function draw() {
  const y = (100 - stage.scrollTop) * 0.22
  box.style.boxShadow = '0 ' + y + 'px 18px #213c4770'
  box.dataset.shadowY = String(y)
}
stage.addEventListener('scroll', draw)
draw()
