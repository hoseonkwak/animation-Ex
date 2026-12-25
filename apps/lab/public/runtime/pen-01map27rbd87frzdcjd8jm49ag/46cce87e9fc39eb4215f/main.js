const control=document.querySelector('button')
control.onclick=()=>{
 const lock=control.getAttribute('aria-pressed')!=='true'
 control.setAttribute('aria-pressed',String(lock))
 control.querySelector('b').textContent=lock?'고정 해제':'조준 고정'
}