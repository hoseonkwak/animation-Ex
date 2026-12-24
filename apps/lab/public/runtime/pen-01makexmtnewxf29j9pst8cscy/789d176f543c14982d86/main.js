const button=document.querySelector('button')
button.onclick=()=>{
 const active=document.querySelector('article').classList.toggle('changed')
 button.setAttribute('aria-pressed',String(active))
 button.textContent=active?'위로 이동':'아래로 이동'
}