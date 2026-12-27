const stage=document.querySelector('main'), control=document.querySelector('button')
control.addEventListener('click',()=>{document.querySelector('output').textContent=stage.classList.contains('alternate')?'30ms':'160ms'})
control.onclick=()=>{
 const changed=stage.classList.toggle('alternate')
 control.textContent=changed?'기본 시차로 복원':'시차 늘리기'
 control.setAttribute('aria-pressed', String(changed))
}