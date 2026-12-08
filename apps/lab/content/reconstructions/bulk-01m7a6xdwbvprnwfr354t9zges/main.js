const menu = {
  커피: ['아메리카노', '라떼'],
  차: ['얼그레이', '민트 티'],
  디저트: ['샘플 케이크', '쿠키'],
}
let count = 0
function render(category) {
  document.querySelector('#menu-items').replaceChildren(
    ...menu[category].map((name) => {
      const item = document.createElement('div')
      item.className = 'menu-item'
      const text = document.createElement('span')
      text.textContent = name
      const button = document.createElement('button')
      button.textContent = '+'
      button.setAttribute('aria-label', name + ' 추가')
      button.addEventListener(
        'click',
        () => (document.querySelector('#cart').textContent = '선택한 메뉴 ' + ++count + '개'),
      )
      item.append(text, button)
      return item
    }),
  )
}
document.querySelectorAll('[data-category]').forEach((button) =>
  button.addEventListener('click', () => {
    document.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', 'false')
    button.setAttribute('aria-pressed', 'true')
    render(button.dataset.category)
  }),
)
render('커피')
