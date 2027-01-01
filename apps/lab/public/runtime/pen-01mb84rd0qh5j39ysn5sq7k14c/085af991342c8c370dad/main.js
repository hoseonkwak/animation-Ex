const stage=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const changed=stage.classList.toggle('active')
 control.textContent=changed?'빵 다시 넣기':'빵 굽기'
 control.setAttribute('aria-pressed',String(changed))
 
}