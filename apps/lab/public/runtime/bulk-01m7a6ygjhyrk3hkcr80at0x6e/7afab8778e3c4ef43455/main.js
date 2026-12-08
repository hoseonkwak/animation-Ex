const item = document.querySelector('#deletable'),
  button = document.querySelector('#delete-button'),
  restore = document.querySelector('#restore')
button.addEventListener('click', () => {
  item.classList.add('removed')
  button.hidden = true
  restore.hidden = false
  document.querySelector('#delete-status').textContent = '샘플 항목을 삭제했습니다.'
})
restore.addEventListener('click', () => {
  item.classList.remove('removed')
  button.hidden = false
  restore.hidden = true
  document.querySelector('#delete-status').textContent = '샘플 항목을 복구했습니다.'
})
