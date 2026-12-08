const toggle = document.querySelector('#menu-toggle'),
  menu = document.querySelector('#full-menu')
function setOpen(open) {
  toggle.setAttribute('aria-expanded', String(open))
  toggle.setAttribute('aria-label', open ? '전체 메뉴 닫기' : '전체 메뉴 열기')
  menu.classList.toggle('open', open)
}
toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'))
menu.querySelectorAll('button').forEach((button) =>
  button.addEventListener('click', () => {
    document.querySelector('#menu-selection').textContent = '선택: ' + button.textContent
    setOpen(false)
  }),
)
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setOpen(false)
})
