const stage=document.querySelector('main'), control=document.querySelector('button')

control.onclick=()=>{
 const changed=stage.classList.toggle('alternate')
 control.textContent=changed?'원근 적용하기':'평면으로 보기'
 control.setAttribute('aria-pressed', String(changed))
}