document.querySelectorAll('[data-client]').forEach((button) =>
  button.addEventListener('click', () => {
    document.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', 'false')
    button.setAttribute('aria-pressed', 'true')
    const detail = document.querySelector('#client-detail')
    detail.querySelector('h2').textContent = button.querySelector('span').textContent
    detail.style.animation = 'none'
    requestAnimationFrame(() => (detail.style.animation = ''))
  }),
)
