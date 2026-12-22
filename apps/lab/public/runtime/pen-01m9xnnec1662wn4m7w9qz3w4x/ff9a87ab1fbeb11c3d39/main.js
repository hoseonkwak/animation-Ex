const panel = document.querySelector('main')
const control = panel.querySelector('button')
control.addEventListener('click', () => {
  const on = panel.classList.toggle('active')
  control.textContent = on ? '두 면만 적용' : '안쪽 여백 적용'
})