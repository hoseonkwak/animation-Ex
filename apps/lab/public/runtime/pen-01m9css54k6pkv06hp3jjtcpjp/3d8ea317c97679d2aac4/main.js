/* global document */
const angle = document.querySelector('#angle'),
  z = document.querySelector('#z')
function draw() {
  const a = Math.max(0, Math.min(55, +angle.value || 0)),
    v = Math.max(0, Math.min(120, +z.value || 0)),
    t = 'translate3d(0,0,' + v + 'px)',
    r = 'rotateY(' + a + 'deg)'
  document.querySelector('.order-a .card').style.transform = t + ' ' + r
  document.querySelector('.order-b .card').style.transform = r + ' ' + t
  document.querySelector('output').textContent =
    '같은 ' + a + '° / ' + v + 'px · CSS 함수는 오른쪽부터 적용됩니다.'
}
angle.addEventListener('input', draw)
z.addEventListener('input', draw)
document.querySelector('#reset').addEventListener('click', () => {
  angle.value = 45
  z.value = 100
  draw()
})
draw()
