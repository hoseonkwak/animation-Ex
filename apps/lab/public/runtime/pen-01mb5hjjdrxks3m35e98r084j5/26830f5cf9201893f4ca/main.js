const panel=document.querySelector('main'), toggle=document.querySelector('button')

toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'왼쪽 위에서 비추기':'오른쪽 아래에서 비추기'
 
}