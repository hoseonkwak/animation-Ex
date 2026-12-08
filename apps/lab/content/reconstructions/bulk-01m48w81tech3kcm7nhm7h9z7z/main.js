document.querySelectorAll('[data-toggle]').forEach((el) =>
  el.addEventListener('click', () => {
    const active = el.classList.toggle('active')
    el.setAttribute('aria-pressed', String(active))
  }),
)
const word = document.querySelector('.long-shadow')
function render(now) {
  const angle = Math.sin(now / 2200) * 0.35 + 0.7
  word.style.textShadow = Array.from({ length: 65 }, (_, i) => {
    const distance = i + 1
    return distance + 'px ' + distance * angle + 'px rgba(149,78,68,.65)'
  }).join(',')
  requestAnimationFrame(render)
}
requestAnimationFrame(render)
