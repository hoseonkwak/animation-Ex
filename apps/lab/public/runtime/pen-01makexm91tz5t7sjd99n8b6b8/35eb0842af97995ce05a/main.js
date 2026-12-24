const button=document.querySelector('button')
button.onclick=()=>{
 const active=document.querySelector('article').classList.toggle('changed')
 button.setAttribute('aria-pressed',String(active))
 button.textContent=active?'여백 좁히기':'여백 넓히기'
}