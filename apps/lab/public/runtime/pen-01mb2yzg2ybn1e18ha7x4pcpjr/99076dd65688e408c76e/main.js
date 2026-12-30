const box=document.querySelector('div'),knob=document.querySelector('span'),button=document.querySelector('button')
function resize(value){
 box.style.setProperty('--reach',value+'%')
 box.classList.toggle('wide',value>16)
 button.textContent=value>16?'가지 좁히기':'가지 넓히기'
}
knob.onpointerdown=e=>knob.setPointerCapture(e.pointerId)
knob.onpointermove=e=>{
 if(!knob.hasPointerCapture(e.pointerId))return
 const b=box.getBoundingClientRect()
 resize(Math.max(7,Math.min(25,(e.clientX-b.left)*100/b.width-50)))
}
button.onclick=()=>resize(box.classList.contains('wide')?12:24)