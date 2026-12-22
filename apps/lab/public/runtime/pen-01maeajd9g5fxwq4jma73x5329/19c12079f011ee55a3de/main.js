const note=document.querySelector('article')
note.ontoggle=e=>document.querySelector('button').setAttribute('aria-expanded',String(e.newState==='open'))