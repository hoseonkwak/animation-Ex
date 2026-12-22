const panel = document.querySelector('main')
const control = panel.querySelector('button')
control.addEventListener('click', () => {
  const on = panel.classList.toggle('active')
  control.textContent = on ? '높이 제한하기' : '목록 펼치기'
})