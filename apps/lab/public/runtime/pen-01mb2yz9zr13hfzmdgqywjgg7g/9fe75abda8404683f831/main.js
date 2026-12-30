const panel=document.querySelector('main'), toggle=document.querySelector('button')

toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'처음으로':'한 칸씩 오르기'
 
}