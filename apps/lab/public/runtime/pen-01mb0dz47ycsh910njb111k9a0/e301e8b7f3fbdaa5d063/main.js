const page=document.querySelector('main'),button=document.querySelector('button')
button.onclick=()=>{
 const changed=page.classList.toggle('changed')
 button.textContent=changed?'일정한 간격으로':'블록별 여백 적용'
}