const panel=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const on=panel.classList.toggle('active')
 btn.textContent=on?'높이 튀기기':'낮게 튀기기'
 btn.setAttribute('aria-pressed',String(on))
 
}