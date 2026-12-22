const panel=document.querySelector('article'),trigger=document.querySelector('button')
panel.ontoggle=event=>{trigger.textContent=event.newState==='open'?'−':'＋'}