const stage=document.querySelector('main'),control=stage.querySelector('button')

control.onclick=()=>{
 const active=stage.classList.toggle('changed')
 control.setAttribute('aria-pressed',String(active))
 control.textContent=active?'카드 두 장 복원':'카드 두 장 빼기'
 
}