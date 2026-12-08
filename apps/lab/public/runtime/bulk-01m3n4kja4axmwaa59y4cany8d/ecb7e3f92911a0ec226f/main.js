let clicks = 0
const button = document.querySelector('#simple')
button.addEventListener('click', (event) => {
  const box = button.getBoundingClientRect(),
    ripple = document.createElement('i')
  ripple.className = 'ripple'
  ripple.style.left = (event.clientX ? event.clientX - box.left : box.width / 2) + 'px'
  ripple.style.top = (event.clientY ? event.clientY - box.top : box.height / 2) + 'px'
  button.append(ripple)
  ripple.addEventListener('animationend', () => ripple.remove())
  document.querySelector('#simple-count').textContent = '클릭 ' + ++clicks + '회'
})
