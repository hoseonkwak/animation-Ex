document.querySelectorAll('.arrows button').forEach((button) =>
  button.addEventListener('click', () => {
    document.querySelector('[aria-current]')?.removeAttribute('aria-current')
    button.setAttribute('aria-current', 'step')
    document.querySelector('#selected').textContent = '현재: ' + button.textContent
  }),
)
