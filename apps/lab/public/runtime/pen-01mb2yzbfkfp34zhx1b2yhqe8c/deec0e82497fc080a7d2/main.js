const panel=document.querySelector('main'), toggle=document.querySelector('button')
panel.querySelector('input').oninput=e=>panel.style.setProperty('--gap',e.target.value+'px')
toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'방사형으로 바꾸기':'부채꼴로 바꾸기'
 
}