const stage=document.querySelector('main'),control=document.querySelector('button')

control.onclick=()=>{
const active=stage.classList.toggle('alternate')
control.textContent=active?'부드럽게 흔들기':'흔들림 키우기'
control.setAttribute('aria-pressed',String(active))

}