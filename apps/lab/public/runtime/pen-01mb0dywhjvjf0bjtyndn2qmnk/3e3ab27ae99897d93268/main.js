const main=document.querySelector('main'), button=document.querySelector('button')

button.onclick=()=>{
  const active=main.classList.toggle('changed')
  button.setAttribute('aria-pressed',String(active))
  button.textContent=active?'원형 창으로 되돌리기':'마스크 넓히기'
  
}