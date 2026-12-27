const stage=document.querySelector('main'), control=document.querySelector('button')

control.onclick=()=>{
 const changed=stage.classList.toggle('alternate')
 control.textContent=changed?'행과 열 함께 움직이기':'열만 움직이기'
 control.setAttribute('aria-pressed', String(changed))
}