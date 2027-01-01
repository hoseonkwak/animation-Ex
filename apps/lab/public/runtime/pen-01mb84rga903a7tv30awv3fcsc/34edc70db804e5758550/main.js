const stage=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const changed=stage.classList.toggle('active')
 control.textContent=changed?'나란히 배치':'격자선 겹치기'
 control.setAttribute('aria-pressed',String(changed))
 
}