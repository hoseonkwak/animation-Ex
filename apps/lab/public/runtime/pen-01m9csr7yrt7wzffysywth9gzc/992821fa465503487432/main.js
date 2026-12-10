/* global document */
const select = document.querySelector('select')
function render() {
  document
    .querySelectorAll('.target')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === select.value)))
  document.querySelector('.selection').textContent =
    '선택: ' + select.options[select.selectedIndex].text
}
document.querySelectorAll('.target').forEach((b) =>
  b.addEventListener('click', () => {
    select.value = b.dataset.value
    render()
  }),
)
select.addEventListener('change', render)
