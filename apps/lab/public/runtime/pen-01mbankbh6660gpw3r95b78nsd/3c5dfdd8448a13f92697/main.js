const panel=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const active=panel.classList.toggle('active')
 control.textContent=active?'배경 채우기':'문단 배경 도려내기'
 control.setAttribute('aria-pressed',String(active))
 
}