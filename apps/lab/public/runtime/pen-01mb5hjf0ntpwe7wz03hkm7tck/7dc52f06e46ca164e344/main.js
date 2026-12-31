const panel=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const on=panel.classList.toggle('active')
 btn.textContent=on?'접힌 자국 보기':'접힌 자국 펴기'
 btn.setAttribute('aria-pressed',String(on))
 
}