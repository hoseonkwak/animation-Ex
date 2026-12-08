const input = document.querySelector('#range-level'),
  card = document.querySelector('.range-card')
function update() {
  const level = Number(input.value),
    ratio = (level - 1) / 27
  document.querySelector('#range-value').value = String(level)
  card.style.setProperty('--progress', ratio * 100 + '%')
  card.style.setProperty('--scale', String(0.45 + ratio * 0.8))
  card.style.setProperty('--level', String(level))
}
input.addEventListener('input', update)
update()
