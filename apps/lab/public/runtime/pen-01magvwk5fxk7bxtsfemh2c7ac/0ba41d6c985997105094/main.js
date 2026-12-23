const button=document.querySelector('button')
button.onclick=()=>{const dark=document.querySelector('main').classList.toggle('dark');button.textContent=dark?'낮으로 전환':'밤으로 전환'}