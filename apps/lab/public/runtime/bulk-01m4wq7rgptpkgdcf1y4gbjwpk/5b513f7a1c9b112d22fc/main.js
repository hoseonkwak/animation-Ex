document.querySelector('#card-details').addEventListener('click', (event) => {
  const open = event.currentTarget.getAttribute('aria-expanded') !== 'true'
  event.currentTarget.setAttribute('aria-expanded', String(open))
  event.currentTarget.textContent = open ? '작업 접기' : '작업 보기'
  document.querySelector('#projects').hidden = !open
})
