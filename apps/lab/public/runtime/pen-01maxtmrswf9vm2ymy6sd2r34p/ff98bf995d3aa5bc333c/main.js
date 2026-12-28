const stage=document.querySelector('main'),control=document.querySelector('button')

control.onclick=()=>{
const active=stage.classList.toggle('alternate')
control.textContent=active?'기본 회전으로':'회전 비율 세 배로'
control.setAttribute('aria-pressed',String(active))

}