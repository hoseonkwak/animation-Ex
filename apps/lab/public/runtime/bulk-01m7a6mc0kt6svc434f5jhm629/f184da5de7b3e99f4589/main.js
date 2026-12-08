document.querySelectorAll('[data-toggle]').forEach((el) =>
  el.addEventListener('click', () => {
    const active = el.classList.toggle('active')
    el.setAttribute('aria-pressed', String(active))
  }),
)
document.querySelector('.half-text').onpointermove = (e) => {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--x', e.clientX - r.left + 'px')
  e.currentTarget.style.setProperty('--y', e.clientY - r.top + 'px')
}
