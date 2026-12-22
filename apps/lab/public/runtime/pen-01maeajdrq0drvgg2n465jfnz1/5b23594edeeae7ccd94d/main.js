const tip=document.querySelector('aside'),buttons=document.querySelectorAll('button')
for(const button of buttons){
 button.onclick=()=>{
  const code=button.style.getPropertyValue('--tone')
  for(const b of buttons)b.setAttribute('aria-expanded',String(b===button))
  tip.dataset.tone=button.textContent
  tip.querySelector('strong').textContent=code
  tip.showPopover()
 }
}
tip.ontoggle=e=>{if(e.newState==='closed')for(const b of buttons)b.setAttribute('aria-expanded','false')}