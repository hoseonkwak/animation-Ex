const stage=document.querySelector('main'),control=document.querySelector('button')
const [weight,arc]=document.querySelectorAll('input')
function draw(){
const bend=Number(arc.value)
document.querySelector('svg').style.strokeWidth=weight.value
for(const p of document.querySelectorAll('path'))p.setAttribute('d','M14 17 Q'+(25-bend*.43)+' '+(60+bend)+' 37 103 Q'+(48+bend*.3)+' '+(68+bend*.5)+' 60 37 Q'+(71-bend*.3)+' '+(68+bend*.5)+' 83 103 Q'+(94+bend*.43)+' '+(60+bend)+' 106 17')
}
weight.oninput=arc.oninput=draw
draw()
control.onclick=()=>{
const active=stage.classList.toggle('alternate')
control.textContent=active?'가늘고 각지게':'두껍고 둥글게'
control.setAttribute('aria-pressed',String(active))
weight.value=active?21:6
arc.value=active?40:0
draw()
}