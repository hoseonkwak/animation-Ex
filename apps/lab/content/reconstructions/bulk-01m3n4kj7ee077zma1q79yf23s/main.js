document.querySelector('#glow').addEventListener('click', (event) => {
  const button = event.currentTarget
  const on = button.getAttribute('aria-pressed') !== 'true'
  button.setAttribute('aria-pressed', String(on))
  button.querySelector('span').textContent = on ? '빛 켜짐' : '빛 켜기'
})
