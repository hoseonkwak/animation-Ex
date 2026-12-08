document.querySelectorAll('[data-toggle]').forEach((el) =>
  el.addEventListener('click', () => {
    const active = el.classList.toggle('active')
    el.setAttribute('aria-pressed', String(active))
  }),
)
