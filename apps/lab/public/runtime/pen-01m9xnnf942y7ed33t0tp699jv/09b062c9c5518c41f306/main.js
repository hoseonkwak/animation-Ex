const panel = document.querySelector('main')
const control = panel.querySelector('button')
const fields = panel.querySelector('.group')
fields.inert = true
control.onclick = () => {
 const open = panel.classList.toggle('active')
 fields.inert = !open
 control.setAttribute('aria-expanded',String(open))
 control.textContent = open ? '참가자 삭제' : '참가자 추가'
}