const panel = document.querySelector('main')
const control = panel.querySelector('button')
control.addEventListener('click', () => {
  const on = panel.classList.toggle('active')
  control.textContent = on ? '여백 줄이기' : '여백 키우기'
})