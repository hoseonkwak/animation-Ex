const panel=document.querySelector('main'), toggle=document.querySelector('button')
const card=panel.querySelector('div')
new ResizeObserver(()=>{panel.querySelector('output').textContent=card.offsetWidth+' × '+card.offsetHeight+' px'}).observe(card)
panel.querySelector('input').oninput=e=>panel.style.setProperty('--w',e.target.value+'px')
toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'높이를 자동으로':'높이를 92px로 고정'
 
}