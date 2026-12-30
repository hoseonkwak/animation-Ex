const panel=document.querySelector('main'), toggle=document.querySelector('button')

toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'수위 높이기':'수위 낮추기'
 
}