let index = 0
function show(value) {
  index = (value + 3) % 3
  document.querySelector('.slides').style.transform = 'translateX(' + -index * 100 + '%)'
  document.querySelector('#slide-count').textContent = index + 1 + ' / 3'
}
document.querySelector('#previous').addEventListener('click', () => show(index - 1))
document.querySelector('#next').addEventListener('click', () => show(index + 1))
