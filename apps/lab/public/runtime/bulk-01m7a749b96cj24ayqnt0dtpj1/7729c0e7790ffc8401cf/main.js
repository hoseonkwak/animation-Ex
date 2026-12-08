let count = 0
document.querySelector('#push-button').addEventListener('click', (event) => {
  event.currentTarget.setAttribute('aria-pressed', String(++count % 2 === 1))
  document.querySelector('#push-count').textContent = count + '회 눌렀습니다'
})
