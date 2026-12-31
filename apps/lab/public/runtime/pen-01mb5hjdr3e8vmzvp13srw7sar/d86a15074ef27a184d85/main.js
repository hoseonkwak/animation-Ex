const panel=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const on=panel.classList.toggle('active')
 btn.textContent=on?'원래 색 보기':'망점 인쇄하기'
 btn.setAttribute('aria-pressed',String(on))
 
}