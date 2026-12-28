const stage=document.querySelector('main'),control=document.querySelector('button')

control.onclick=()=>{
const active=stage.classList.toggle('alternate')
control.textContent=active?'엇갈리게 놓기':'세로로 정렬하기'
control.setAttribute('aria-pressed',String(active))

}