const stage=document.querySelector('main'),control=document.querySelector('button')

control.onclick=()=>{
const active=stage.classList.toggle('alternate')
control.textContent=active?'입체로 펼치기':'깊이 합치기'
control.setAttribute('aria-pressed',String(active))

}