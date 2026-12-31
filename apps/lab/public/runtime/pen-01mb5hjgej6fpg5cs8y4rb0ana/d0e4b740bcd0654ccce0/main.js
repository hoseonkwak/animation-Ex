const panel=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const on=panel.classList.toggle('active')
 btn.textContent=on?'레이어 펼치기':'한 칸에 겹치기'
 btn.setAttribute('aria-pressed',String(on))
 
}