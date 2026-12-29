const main=document.querySelector('main'), button=document.querySelector('button')

button.onclick=()=>{
  const active=main.classList.toggle('changed')
  button.setAttribute('aria-pressed',String(active))
  button.textContent=active?'왼쪽 위로 시점 이동':'오른쪽 아래로 시점 이동'
  
}