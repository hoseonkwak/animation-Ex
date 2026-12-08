document.querySelectorAll('.rating button').forEach((button) =>
  button.addEventListener('click', () => {
    const group = button.closest('.rating'),
      value = Number(button.dataset.value)
    group
      .querySelectorAll('button')
      .forEach((item) =>
        item.setAttribute('aria-pressed', String(Number(item.dataset.value) <= value)),
      )
    document.querySelector('#rating-status').textContent =
      group.dataset.kind + ' ' + value + '점 선택'
  }),
)
