document.querySelector('#cyber-mode').addEventListener('click', (event) => {
  const on = document.querySelector('.cyber-panel').classList.toggle('boost')
  event.currentTarget.setAttribute('aria-pressed', String(on))
  document.querySelector('#cyber-status').textContent = on
    ? 'BOOST / 가속 모드'
    : 'STANDARD / 표준 모드'
})
