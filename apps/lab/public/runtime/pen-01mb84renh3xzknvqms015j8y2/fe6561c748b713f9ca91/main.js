const stage=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const changed=stage.classList.toggle('active')
 control.textContent=changed?'띠 폭 줄이기':'띠 폭 늘리기'
 control.setAttribute('aria-pressed',String(changed))
 stage.querySelector('output').textContent=changed?'반복 주기 75px':'반복 주기 36px'
}