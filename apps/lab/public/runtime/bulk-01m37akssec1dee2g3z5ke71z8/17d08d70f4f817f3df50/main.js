const deck = document.querySelector('.deck'),
  cards = [...document.querySelectorAll('[data-character]')],
  close = document.getElementById('close-focus'),
  status = document.getElementById('status')
let focused = '',
  last = '',
  changes = 0
function hover(id) {
  if (!focused) {
    deck.dataset.hover = id
    changes++
  }
}
function focus(id) {
  focused = id
  last = id
  deck.dataset.focused = id
  deck.dataset.hover = ''
  for (const card of cards) {
    const selected = card.dataset.character === id
    card.hidden = !selected
    card.setAttribute('aria-expanded', String(selected))
  }
  close.hidden = false
  close.focus()
  status.value = id.toUpperCase() + ' 집중 보기 · Esc로 닫기'
  changes++
}
function reset() {
  const previous = last
  focused = ''
  deck.dataset.focused = ''
  deck.dataset.hover = ''
  for (const card of cards) {
    card.hidden = false
    card.setAttribute('aria-expanded', 'false')
  }
  close.hidden = true
  status.value = '세 로봇 중 하나를 선택하세요.'
  cards.find((c) => c.dataset.character === previous)?.focus()
  changes++
}
for (const card of cards) {
  const id = card.dataset.character
  card.addEventListener('pointerenter', () => hover(id))
  card.addEventListener('pointerleave', () => hover(''))
  card.addEventListener('focus', () => hover(id))
  card.addEventListener('blur', () => hover(''))
  card.addEventListener('click', () => focus(id))
  card.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const next = (cards.indexOf(card) + (e.key === 'ArrowRight' ? 1 : 2)) % 3
      cards[next].focus()
    }
  })
}
close.addEventListener('click', reset)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && focused) {
    e.preventDefault()
    reset()
  } else if (focused && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault()
    const next =
      (cards.findIndex((c) => c.dataset.character === focused) + (e.key === 'ArrowRight' ? 1 : 2)) %
      3
    focus(cards[next].dataset.character)
  }
})
window.__motionIndependentPosterRead = () => ({
  focused,
  hovered: deck.dataset.hover,
  changes,
  activeElement:
    document.activeElement?.id ||
    document.activeElement?.dataset.character ||
    document.activeElement?.tagName,
  cards: cards.map((c) => ({
    id: c.dataset.character,
    hidden: c.hidden,
    expanded: c.getAttribute('aria-expanded'),
    bounds: c.getBoundingClientRect().toJSON(),
    art: c.querySelector('svg').getBoundingClientRect().toJSON(),
    name: c.querySelector('.name').getBoundingClientRect().toJSON(),
    arm: getComputedStyle(c.querySelector('.arm')).transform,
  })),
  closeVisible: !close.hidden,
  closeBounds: close.getBoundingClientRect().toJSON(),
  status: status.value,
})
