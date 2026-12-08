const categories = [
  { key: '바다', en: 'sea', colours: ['#32899e', '#175067'] },
  { key: '산', en: 'mountain', colours: ['#a89cce', '#434d78'] },
  { key: '숲', en: 'forest', colours: ['#70a98a', '#225c4b'] },
  { key: '도시', en: 'city', colours: ['#ce9b8f', '#6e4b70'] },
]
const images = categories.flatMap((category, c) =>
  Array.from({ length: 3 }, (_, i) => ({
    ...category,
    id: c * 3 + i,
    title: category.key + '의 순간 ' + (i + 1),
    variant: i,
  })),
)
let selected = null
function drawing(image) {
  const [a, b] = image.colours
  const sun = 50 + image.variant * 90
  const middle =
    image.key === '도시'
      ? '<path d="M0 160V75H45V110H85V40H135V90H180V65H230V120H280V50H320V220H0Z" fill="' +
        b +
        '"/>'
      : '<path d="M0 185 80 ' +
        (70 + image.variant * 20) +
        ' 175 190 245 100 320 180V220H0Z" fill="' +
        b +
        '"/>'
  return (
    '<svg viewBox="0 0 320 220" role="img" aria-label="직접 그린 ' +
    image.key +
    ' 샘플"><rect width="320" height="220" fill="' +
    a +
    '"/><circle cx="' +
    sun +
    '" cy="65" r="30" fill="#ffe5a0"/>' +
    middle +
    '<path d="M0 205Q80 165 160 200T320 180V220H0" fill="#ffffff25"/></svg>'
  )
}
function render(query = '') {
  const normalized = query.trim().toLowerCase()
  const rows = images.filter(
    (image) =>
      !normalized ||
      image.key.includes(normalized) ||
      image.en.includes(normalized) ||
      image.title.includes(normalized),
  )
  const results = document.querySelector('#search-results')
  results.replaceChildren(
    ...rows.map((image, i) => {
      const button = document.createElement('button')
      button.className = 'result-card'
      button.style.setProperty('--i', String(i))
      button.setAttribute('aria-pressed', String(selected === image.id))
      button.innerHTML = drawing(image) + '<span>' + image.title + '</span>'
      button.addEventListener('click', () => {
        selected = image.id
        document
          .querySelectorAll('.result-card')
          .forEach((card) => card.setAttribute('aria-pressed', 'false'))
        button.setAttribute('aria-pressed', 'true')
        const scene = document.querySelector('.search-scene')
        scene.style.setProperty('--scene-a', image.colours[0])
        scene.style.setProperty('--scene-b', image.colours[1])
        document.querySelector('#search-heading').textContent = image.title
      })
      return button
    }),
  )
  document.querySelector('#result-count').textContent = rows.length
    ? '샘플 이미지 ' + rows.length + '개'
    : '검색 결과가 없습니다. 바다·산·숲·도시를 검색하세요.'
}
function search() {
  render(document.querySelector('#offline-query').value)
}
document.querySelector('#offline-search').addEventListener('click', search)
document.querySelector('#offline-query').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    search()
  }
})
document.querySelectorAll('[data-query]').forEach((button) =>
  button.addEventListener('click', () => {
    document
      .querySelectorAll('[data-query]')
      .forEach((item) => item.setAttribute('aria-pressed', 'false'))
    button.setAttribute('aria-pressed', 'true')
    document.querySelector('#offline-query').value = button.dataset.query
    search()
  }),
)
document.querySelector('#search-reset').addEventListener('click', () => {
  selected = null
  document.querySelector('#offline-query').value = ''
  document.querySelector('#search-heading').textContent = '무엇을 찾고 있나요?'
  render()
})
render()
