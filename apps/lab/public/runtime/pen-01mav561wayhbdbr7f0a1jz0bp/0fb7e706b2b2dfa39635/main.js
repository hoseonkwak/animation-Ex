const stage=document.querySelector('main'), control=document.querySelector('button')

control.onclick=()=>{
 const changed=stage.classList.toggle('alternate')
 control.textContent=changed?'동시에 등장':'0.5초씩 늦게 등장'
 control.setAttribute('aria-pressed', String(changed))
}