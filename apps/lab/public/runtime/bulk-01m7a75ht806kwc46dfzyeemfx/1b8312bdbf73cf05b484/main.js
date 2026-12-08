document.querySelector('#download').addEventListener('click', (event) => {
  const button = event.currentTarget
  button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'))
})
