const stage=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'색상 복원':'채널별 흑백 비교'
 
}