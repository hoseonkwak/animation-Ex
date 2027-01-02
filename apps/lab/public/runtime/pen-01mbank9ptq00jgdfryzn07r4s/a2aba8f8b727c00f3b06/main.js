const panel=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const active=panel.classList.toggle('active')
 control.textContent=active?'첫 그림자만':'그림자 세 겹 연결'
 control.setAttribute('aria-pressed',String(active))
 
}