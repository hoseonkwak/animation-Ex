document.querySelectorAll('.trigger').forEach((button) =>
  button.addEventListener('click', () => {
    if (button.getAttribute('role') === 'switch') {
      const checked = button.getAttribute('aria-checked') !== 'true'
      button.setAttribute('aria-checked', String(checked))
      return
    }
    const active = document.querySelector('.demo').classList.toggle('is-active')
    button.setAttribute('aria-pressed', String(active))
  }),
)
