const box = document.querySelector('.scroll-demo')
function update() {
  const p = box.scrollTop / (box.scrollHeight - box.clientHeight)
  box.style.setProperty('--p', p)
  document.querySelector('#progress').textContent = Math.round(p * 100) + '%'
  box.dataset.progress = p
}
box.addEventListener('scroll', update)
document.querySelector('#scroll-demo-button').onclick = () => {
  box.scrollTop = box.scrollTop > 400 ? 0 : box.scrollTop + 230
}
update()
