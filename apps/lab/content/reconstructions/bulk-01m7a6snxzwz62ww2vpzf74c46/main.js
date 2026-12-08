document.querySelectorAll('.pages button').forEach((button) =>
  button.addEventListener('click', () => {
    button.parentElement.querySelector('[aria-current]')?.removeAttribute('aria-current')
    button.setAttribute('aria-current', 'page')
    document.querySelector('#page-status').textContent = '페이지 ' + button.textContent
  }),
)
