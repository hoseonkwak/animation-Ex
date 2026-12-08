const form = document.querySelector('#todo-form'),
  list = document.querySelector('#tasks')
function update() {
  document.querySelector('#count').textContent =
    '남은 일 ' + list.querySelectorAll('input:not(:checked)').length + '개'
}
form.querySelector('button').addEventListener('click', (event) => {
  event.preventDefault()
  const input = document.querySelector('#task')
  if (!input.value.trim()) return
  const row = document.createElement('li'),
    label = document.createElement('label'),
    check = document.createElement('input'),
    remove = document.createElement('button')
  check.type = 'checkbox'
  label.append(check, ' ✨ ' + input.value.trim())
  remove.type = 'button'
  remove.className = 'remove'
  remove.textContent = '×'
  remove.setAttribute('aria-label', '할 일 삭제')
  row.append(label, remove)
  list.append(row)
  input.value = ''
  update()
})
list.addEventListener('change', update)
list.addEventListener('click', (event) => {
  if (event.target.closest('.remove')) {
    event.target.closest('li').remove()
    update()
  }
})

document.querySelector('#todo-form').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    document.querySelector('#todo-form button').click()
  }
})
