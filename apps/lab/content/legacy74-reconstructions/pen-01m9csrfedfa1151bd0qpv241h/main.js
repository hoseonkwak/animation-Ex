/* global document */
const list = document.querySelector('.focus-list'),
  ring = document.querySelector('.focus-ring')
list.querySelectorAll('button').forEach((button) =>
  button.addEventListener('focus', () => {
    ring.style.top = button.offsetTop - 2 + 'px'
    ring.style.height = button.offsetHeight + 4 + 'px'
    ring.dataset.target = button.textContent
  }),
)
