const panel = document.querySelector('main')
const control = panel.querySelector('button')
control.addEventListener('click', () => {
  const on = panel.classList.toggle('active')
  control.textContent = on ? '넓게 보기' : '간결하게 보기'
})