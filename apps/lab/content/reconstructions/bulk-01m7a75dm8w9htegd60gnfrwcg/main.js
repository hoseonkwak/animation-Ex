document.querySelectorAll('.tile').forEach((button) =>
  button.addEventListener('click', () => {
    const selected = button.getAttribute('aria-pressed') === 'true'
    document.querySelectorAll('.tile').forEach((item) => item.setAttribute('aria-pressed', 'false'))
    button.setAttribute('aria-pressed', String(!selected))
  }),
)
