const stage=document.querySelector('main'), control=document.querySelector('button')

control.onclick=()=>{
 const changed=stage.classList.toggle('alternate')
 control.textContent=changed?'차례대로 호흡':'모든 글자 함께 호흡'
 control.setAttribute('aria-pressed', String(changed))
}