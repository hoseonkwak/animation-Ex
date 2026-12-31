const panel=document.querySelector('main'), toggle=document.querySelector('button')

toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'점을 앞으로':'사선을 앞으로'
 document.querySelector("output").textContent=active?"사선 → 점 → 바탕":"점 → 사선 → 바탕"
}