const stage=document.querySelector('main'), control=document.querySelector('button')

control.onclick=()=>{
 const changed=stage.classList.toggle('alternate')
 control.textContent=changed?'두 겹의 빛 보기':'맥동하는 빛 숨기기'
 control.setAttribute('aria-pressed', String(changed))
}