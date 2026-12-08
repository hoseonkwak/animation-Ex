const button = document.querySelector('#progress'),
  label = document.querySelector('#progress-label')
let timer
button.addEventListener('click', () => {
  clearTimeout(timer)
  button.classList.remove('running', 'complete')
  void button.offsetWidth
  button.classList.add('running')
  label.textContent = '진행 중'
  timer = setTimeout(() => {
    button.classList.add('complete')
    label.textContent = '완료 ✓'
  }, 1250)
})
