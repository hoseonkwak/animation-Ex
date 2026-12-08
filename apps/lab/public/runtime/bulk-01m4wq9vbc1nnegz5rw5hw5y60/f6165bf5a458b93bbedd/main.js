const strip = document.querySelector('#browser-tabs'),
  address = document.querySelector('#tab-address')
let next = 4,
  active = 1,
  tabs = [
    { id: 1, name: 'Motion 1', address: 'motion.example/1' },
    { id: 2, name: 'Motion 2', address: 'motion.example/2' },
    { id: 3, name: 'Motion 3', address: 'motion.example/3' },
  ],
  drag = null
function render() {
  strip.replaceChildren(
    ...tabs.map((tab) => {
      const element = document.createElement('div')
      element.className = 'browser-tab'
      element.dataset.tabId = String(tab.id)
      element.setAttribute('role', 'tab')
      element.setAttribute('tabindex', tab.id === active ? '0' : '-1')
      element.setAttribute('aria-selected', String(tab.id === active))
      const name = document.createElement('span')
      name.className = 'tab-name'
      name.textContent = tab.name
      const close = document.createElement('button')
      close.className = 'close-tab'
      close.type = 'button'
      close.tabIndex = tab.id === active ? 0 : -1
      close.textContent = '×'
      close.setAttribute('aria-label', tab.name + ' 닫기')
      close.addEventListener('click', (event) => {
        event.stopPropagation()
        if (tabs.length <= 1) {
          document.querySelector('#tabs-status').textContent = '마지막 탭은 유지합니다.'
          return
        }
        const index = tabs.findIndex((item) => item.id === tab.id)
        tabs = tabs.filter((item) => item.id !== tab.id)
        if (active === tab.id) active = tabs[Math.min(index, tabs.length - 1)].id
        render()
      })
      element.append(name, close)
      element.addEventListener('click', () => {
        if (drag?.moved) return
        active = tab.id
        render()
      })
      element.addEventListener('keydown', (event) => {
        if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) {
          event.preventDefault()
          const index = tabs.findIndex((item) => item.id === tab.id)
          const destination =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? tabs.length - 1
                : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
          active = tabs[destination].id
          render()
          strip.querySelector('[aria-selected="true"]').focus()
          return
        }
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          active = tab.id
          render()
        }
      })
      element.addEventListener('pointerdown', (event) => {
        if (event.target.closest('.close-tab')) return
        drag = { id: tab.id, x: event.clientX, moved: false }
        element.setPointerCapture(event.pointerId)
      })
      element.addEventListener('pointermove', (event) => {
        if (!drag || drag.id !== tab.id) return
        if (Math.abs(event.clientX - drag.x) > 10) {
          drag.moved = true
          element.classList.add('dragging')
        }
      })
      element.addEventListener('pointerup', (event) => {
        if (!drag || drag.id !== tab.id) return
        const moved = drag.moved
        let target = null
        if (moved)
          for (const candidate of strip.querySelectorAll('.browser-tab')) {
            const box = candidate.getBoundingClientRect()
            if (event.clientX >= box.left && event.clientX <= box.right)
              target = Number(candidate.dataset.tabId)
          }
        if (target && target !== tab.id) {
          const original = tabs.findIndex((item) => item.id === tab.id),
            destination = tabs.findIndex((item) => item.id === target),
            [value] = tabs.splice(original, 1)
          tabs.splice(destination, 0, value)
        }
        if (!moved) active = tab.id
        drag = null
        render()
      })
      element.addEventListener('pointercancel', () => {
        drag = null
        element.classList.remove('dragging')
      })
      return element
    }),
  )
  const tab = tabs.find((item) => item.id === active)
  document.querySelector('#tab-title').textContent = tab.name
  address.value = tab.address
  document
    .querySelector('.sample-picture')
    .style.setProperty('--sky', ['#d2bedf', '#a5c9d9', '#c3d1a5', '#d5b199'][(tab.id - 1) % 4])
  document.querySelector('#tabs-status').textContent = tabs.length + '개의 샘플 탭이 열려 있습니다.'
}
document.querySelector('#tab-add').addEventListener('click', () => {
  const id = next++
  tabs.push({ id, name: '새 탭 ' + id, address: 'motion.example/' + id })
  active = id
  render()
})
address.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    const tab = tabs.find((item) => item.id === active)
    tab.address = address.value
    tab.name = address.value.trim() || '빈 페이지'
    render()
  }
})
render()
