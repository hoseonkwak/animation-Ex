document.querySelectorAll('.trail button').forEach((button) =>
  button.addEventListener('click', () => {
    button.parentElement.querySelector('[aria-current]')?.removeAttribute('aria-current')
    button.setAttribute('aria-current', 'step')
  }),
)
