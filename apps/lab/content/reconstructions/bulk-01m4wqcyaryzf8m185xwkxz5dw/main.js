const card = document.querySelector('.drag-card'),
  zones = [...document.querySelectorAll('.drop-zone')]
let drag = null
function report() {
  document.querySelector('#drop-status').textContent =
    '현재 위치: ' + card.parentElement.querySelector('h2').textContent
}
function reset() {
  card.classList.remove('dragging')
  card.style.transform = ''
  zones.forEach((zone) => zone.classList.remove('over'))
  drag = null
}
card.addEventListener('pointerdown', (event) => {
  drag = { x: event.clientX, y: event.clientY }
  card.setPointerCapture(event.pointerId)
  card.classList.add('dragging')
})
card.addEventListener('pointermove', (event) => {
  if (!drag) return
  card.style.transform =
    'translate(' + (event.clientX - drag.x) + 'px,' + (event.clientY - drag.y) + 'px) rotate(3deg)'
  zones.forEach((zone) => {
    const box = zone.getBoundingClientRect()
    zone.classList.toggle(
      'over',
      event.clientX >= box.left &&
        event.clientX <= box.right &&
        event.clientY >= box.top &&
        event.clientY <= box.bottom,
    )
  })
})
card.addEventListener('pointerup', (event) => {
  if (!drag) return
  const target = zones.find((zone) => {
    const box = zone.getBoundingClientRect()
    return (
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom
    )
  })
  if (target) target.append(card)
  reset()
  report()
})
card.addEventListener('pointercancel', reset)
function move() {
  zones.find((zone) => zone !== card.parentElement).append(card)
  report()
}
document.querySelector('#move-card').addEventListener('click', move)
card.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    move()
  }
})
