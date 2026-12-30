const panel=document.querySelector('main'), toggle=document.querySelector('button')

toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'함께 회전':'아래 방향 고정'
 panel.querySelector('output').textContent=active?'각도 고정':'자동 회전'
}