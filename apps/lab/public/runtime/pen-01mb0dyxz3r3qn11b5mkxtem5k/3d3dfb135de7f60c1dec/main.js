const main=document.querySelector('main'), button=document.querySelector('button')

button.onclick=()=>{
  const active=main.classList.toggle('changed')
  button.setAttribute('aria-pressed',String(active))
  button.textContent=active?'기본 너비로 복원':'탐색 열 넓히기'
  main.querySelector('nav').style.width=active?'min(49vw,240px)':'90px'
}