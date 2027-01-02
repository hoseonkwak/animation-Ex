const panel=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const active=panel.classList.toggle('active')
 control.textContent=active?'두 칸에 각각 그림자':'카드 전체에 그림자'
 control.setAttribute('aria-pressed',String(active))
 
}