const panel = document.querySelector('main')
const control = panel.querySelector('button')
control.addEventListener('click', () => {
  const on = panel.classList.toggle('active')
  control.textContent = on ? '그림 축소' : '그림 확대'
})