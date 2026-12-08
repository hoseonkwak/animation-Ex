document.querySelector('#future').addEventListener('click', (event) => {
  const button = event.currentTarget,
    on = button.getAttribute('aria-pressed') !== 'true'
  button.setAttribute('aria-pressed', String(on))
  document.querySelector('#future-status').textContent = on ? '스캔 실행 중' : '대기 상태'
})
