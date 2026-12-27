const stage=document.querySelector('main'), control=document.querySelector('button')

control.onclick=()=>{
 const changed=stage.classList.toggle('alternate')
 control.textContent=changed?'경로 다시 그리기':'경로를 거꾸로 지우기'
 control.setAttribute('aria-pressed', String(changed))
}