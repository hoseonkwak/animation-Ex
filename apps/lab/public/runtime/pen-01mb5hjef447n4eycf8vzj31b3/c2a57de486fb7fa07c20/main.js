const panel=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const on=panel.classList.toggle('active')
 btn.textContent=on?'일정 접기':'저녁 일정 펼치기'
 btn.setAttribute('aria-pressed',String(on))
 panel.querySelector('span').hidden=!on
}