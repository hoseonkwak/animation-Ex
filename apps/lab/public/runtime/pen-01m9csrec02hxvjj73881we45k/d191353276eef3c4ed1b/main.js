/* global document */
document.querySelectorAll('[data-item]').forEach((b) =>
  b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true'
    b.setAttribute('aria-pressed', String(on))
    b.querySelector('span').textContent = on ? '✓' : '＋'
    const values = [...document.querySelectorAll('[data-item][aria-pressed=true]')].map((el) =>
      el.textContent.slice(1),
    )
    document.querySelector('.chosen').textContent = values.length
      ? '선택: ' + values.join(', ')
      : '선택한 준비물이 없습니다.'
  }),
)
