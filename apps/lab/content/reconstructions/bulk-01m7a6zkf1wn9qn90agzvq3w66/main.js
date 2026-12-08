const form = document.querySelector('#search-form'),
  input = document.querySelector('#query'),
  submit = document.querySelector('#search-submit'),
  toggle = document.querySelector('#search-toggle')
toggle.addEventListener('click', () => {
  const open = form.classList.toggle('open')
  toggle.setAttribute('aria-expanded', String(open))
  submit.hidden = !open
  if (open) input.focus()
})
submit.addEventListener('click', (event) => {
  event.preventDefault()
  document.querySelector('#search-result').textContent =
    '로컬 검색: ' + (input.value || '검색어를 입력하세요')
})

document.querySelector('#search-form').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    document.querySelector('#search-submit').click()
  }
})
