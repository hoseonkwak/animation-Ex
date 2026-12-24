const button=document.querySelector('button')
button.onclick=()=>{
 const active=document.querySelector('article').classList.toggle('changed')
 button.setAttribute('aria-pressed',String(active))
 button.textContent=active?'처음 모양':'모양 바꾸기'
}