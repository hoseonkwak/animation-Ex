let offset = 0
const numbers = [
  'TWELVE',
  'ONE',
  'TWO',
  'THREE',
  'FOUR',
  'FIVE',
  'SIX',
  'SEVEN',
  'EIGHT',
  'NINE',
  'TEN',
  'ELEVEN',
]
function render() {
  const date = new Date(Date.now() + offset * 60000)
  document.querySelector('#clockwords').textContent =
    'IT IS ' +
    numbers[date.getHours() % 12] +
    ' ' +
    String(date.getMinutes()).padStart(2, '0') +
    ' MINUTES'
  document.querySelector('#clocktime').textContent = date.toLocaleTimeString('en-GB')
  document.body.dataset.minute = String(date.getMinutes())
}
document.querySelector('#minute').onclick = () => {
  offset++
  render()
}
render()
setInterval(render, 1000)
