const panel=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const on=panel.classList.toggle('active')
 btn.textContent=on?'다시 움직이기':'몸 펴고 멈추기'
 btn.setAttribute('aria-pressed',String(on))
 
}