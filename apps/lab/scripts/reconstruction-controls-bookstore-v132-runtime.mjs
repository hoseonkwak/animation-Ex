/* global document, window, getComputedStyle */
// Independently authored carousel controller. Copyright Kwak Motion Lab. MIT.
export function mountBookStoreCarouselV132() {
  const host = document.querySelector('.native-book-carousel')
  const cells = Array.from(host.querySelectorAll('.book-cell'))
  if (cells.length !== 5) throw Error('BOOKSTORE_EXPECTED_FIVE_CELLS')
  let selected = 0
  let pointer = null
  let offset = 0
  const previous = document.createElement('button')
  const next = document.createElement('button')
  const status = document.createElement('span')
  previous.className = 'native-book-prev'
  next.className = 'native-book-next'
  previous.type = next.type = 'button'
  previous.textContent = '‹'
  next.textContent = '›'
  previous.setAttribute('aria-label', '이전 책')
  next.setAttribute('aria-label', '다음 책')
  status.className = 'native-book-status'
  status.setAttribute('aria-live', 'polite')
  host.append(previous, next, status)
  host.tabIndex = 0
  host.setAttribute('role', 'region')
  host.setAttribute('aria-label', '책 다섯 권 순환 슬라이더, 좌우 방향키로 이동')
  host.querySelectorAll('img').forEach((image) => (image.draggable = false))
  function render(animate = true) {
    const width = parseFloat(getComputedStyle(cells[0]).width)
    const step = width + 1
    cells.forEach((cell, index) => {
      let distance = (index - selected + cells.length) % cells.length
      if (distance > 2) distance -= cells.length
      const old = Number(cell.dataset.carouselDistance)
      const wrapsOutside = Number.isFinite(old) && Math.abs(old - distance) > 1
      cell.style.transition =
        !animate || wrapsOutside ? 'none' : 'transform 420ms cubic-bezier(.22,.8,.2,1)'
      cell.style.transform = 'translateX(' + (distance * step - width / 2 + offset) + 'px)'
      cell.dataset.carouselDistance = String(distance)
      cell.classList.toggle('is-selected', index === selected)
      cell.setAttribute('aria-current', String(index === selected))
      cell.setAttribute('role', 'group')
      cell.setAttribute('aria-label', '책 ' + (index + 1) + ' / 5')
      cell.inert = Math.abs(distance) > 1
    })
    host.dataset.selectedIndex = String(selected)
    status.textContent = '책 ' + (selected + 1) + ' / 5'
  }
  function select(index) {
    selected = (index + cells.length) % cells.length
    offset = 0
    render(true)
  }
  previous.addEventListener('click', () => select(selected - 1))
  next.addEventListener('click', () => select(selected + 1))
  host.addEventListener('keydown', (event) => {
    if (event.target !== host) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      select(selected + (event.key === 'ArrowRight' ? 1 : -1))
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      select(event.key === 'Home' ? 0 : 4)
    }
  })
  host.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('button,input,label,a')) return
    pointer = { id: event.pointerId, x: event.clientX }
    host.setPointerCapture(event.pointerId)
    host.classList.add('native-book-dragging')
  })
  host.addEventListener('pointermove', (event) => {
    if (!pointer || pointer.id !== event.pointerId) return
    offset = event.clientX - pointer.x
    render(false)
  })
  function finish(event, canceled = false) {
    if (!pointer || (event && event.pointerId !== pointer.id)) return
    const delta = offset
    pointer = null
    host.classList.remove('native-book-dragging')
    if (!canceled && Math.abs(delta) > 40) select(selected + (delta < 0 ? 1 : -1))
    else {
      offset = 0
      render(true)
    }
  }
  host.addEventListener('pointerup', (event) => finish(event))
  host.addEventListener('pointercancel', (event) => finish(event, true))
  host.addEventListener('lostpointercapture', (event) => finish(event, true))
  window.addEventListener('blur', () => finish(null, true))
  window.addEventListener('resize', () => {
    pointer = null
    offset = 0
    host.classList.remove('native-book-dragging')
    render(false)
  })
  document.querySelectorAll('.rating label').forEach((label) => {
    const control = document.getElementById(label.htmlFor)
    if (!control) return
    label.tabIndex = 0
    label.setAttribute('role', 'checkbox')
    label.setAttribute('aria-label', '별점 ' + control.value)
    const sync = () => label.setAttribute('aria-checked', String(control.checked))
    control.addEventListener('change', sync)
    label.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        control.click()
      }
    })
    sync()
  })
  document
    .querySelectorAll('.book-type')
    .forEach((link) => link.addEventListener('click', (event) => event.preventDefault()))
  render(false)
}
