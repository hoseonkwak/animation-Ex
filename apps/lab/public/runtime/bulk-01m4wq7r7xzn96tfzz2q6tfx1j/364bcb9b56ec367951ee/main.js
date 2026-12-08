document.querySelector('#blog-more').addEventListener('click', (event) => {
  const button = event.currentTarget,
    open = button.getAttribute('aria-expanded') !== 'true'
  button.setAttribute('aria-expanded', String(open))
  button.textContent = open ? '접기 −' : '계속 읽기 ＋'
  document.querySelector('#blog-body').hidden = !open
})
