let value = 0,
  busy = false
const cube = document.querySelector('.number-cube')
document.querySelector('#increment').addEventListener('click', () => {
  if (busy) return
  busy = true
  cube.querySelector('.bottom').textContent = String(value + 1)
  cube.classList.add('turn')
  setTimeout(() => {
    value++
    cube.style.transition = 'none'
    cube.querySelector('.front').textContent = String(value)
    cube.classList.remove('turn')
    void cube.offsetWidth
    cube.style.transition = ''
    document.querySelector('#counter-value').textContent = '현재 값 ' + value
    busy = false
  }, 570)
})
