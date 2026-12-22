const buttons=document.querySelectorAll('button')
buttons.forEach(button=>button.onclick=()=>buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button))))