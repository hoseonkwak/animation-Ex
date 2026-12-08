const handle = document.querySelector('#pull-handle'),
  nav = document.querySelector('#pull-nav')
let start = null,
  moved = false
function open(value) {
  nav.classList.toggle('open', value)
  handle.setAttribute('aria-expanded', String(value))
  handle.textContent = value ? '↑ 닫기' : '↓ 당겨서 열기'
  document.querySelector('#pull-result').textContent = value
    ? '메뉴가 열렸습니다.'
    : '핸들을 아래로 70px 이상 당겨 보세요.'
}
handle.addEventListener('pointerdown', (event) => {
  start = event.clientY
  moved = false
  handle.setPointerCapture(event.pointerId)
})
handle.addEventListener('pointermove', (event) => {
  if (start === null) return
  const delta = Math.max(0, event.clientY - start)
  moved = delta > 10
  handle.style.setProperty('--pull', Math.min(delta, 80) + 'px')
  if (delta > 70) open(true)
})
handle.addEventListener('pointerup', () => {
  start = null
  handle.style.setProperty('--pull', '0px')
})
handle.addEventListener('click', () => {
  if (!moved) open(handle.getAttribute('aria-expanded') !== 'true')
})
