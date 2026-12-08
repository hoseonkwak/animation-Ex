document.querySelector('#lock').addEventListener('click', (event) => {
  const button = event.currentTarget,
    open = button.getAttribute('aria-pressed') !== 'true'
  button.setAttribute('aria-pressed', String(open))
  button.setAttribute('aria-label', open ? '자물쇠 잠그기' : '자물쇠 열기')
  button.querySelector('span').textContent = open ? '열림' : '잠김'
})
