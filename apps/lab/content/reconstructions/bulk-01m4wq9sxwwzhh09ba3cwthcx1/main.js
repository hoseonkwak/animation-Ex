let count = 1
const tabs = document.querySelector('.tabs'),
  title = document.querySelector('#web-title'),
  input = document.querySelector('#address')
function select(button) {
  tabs.querySelector('[aria-selected=true]')?.setAttribute('aria-selected', 'false')
  button.setAttribute('aria-selected', 'true')
  title.textContent = button.textContent
}
tabs.addEventListener('click', (event) => {
  const button = event.target.closest('.tab')
  if (button) select(button)
})
document.querySelector('#new-tab').addEventListener('click', () => {
  const tab = document.createElement('button')
  tab.className = 'tab'
  tab.setAttribute('aria-selected', 'false')
  tab.textContent = '새 탭 ' + ++count
  tabs.insertBefore(tab, document.querySelector('#new-tab'))
  select(tab)
})
document.querySelector('#address-form button').addEventListener('click', (event) => {
  event.preventDefault()
  const active = tabs.querySelector('[aria-selected=true]')
  active.textContent = input.value.trim() || '빈 페이지'
  title.textContent = active.textContent
})

document.querySelector('#address-form').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    document.querySelector('#address-form button').click()
  }
})
