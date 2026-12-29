const main=document.querySelector('main'), button=document.querySelector('button')

button.onclick=()=>{
  const active=main.classList.toggle('changed')
  button.setAttribute('aria-pressed',String(active))
  button.textContent=active?'가로쓰기로 복원':'오른쪽만 세로쓰기'
  main.querySelector('p:last-child').textContent=active?'세로쓰기':'가로쓰기'
}