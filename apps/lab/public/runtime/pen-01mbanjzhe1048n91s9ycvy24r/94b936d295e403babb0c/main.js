const panel=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const active=panel.classList.toggle('active')
 control.textContent=active?'정사각형으로':'타일을 납작하게'
 control.setAttribute('aria-pressed',String(active))
 panel.querySelector('output').textContent=active?'148 × 52 px':'80 × 80 px'
}