const inputs=[...document.querySelectorAll('input')],poster=document.querySelector('div')
const cuts=['circle(49%)','polygon(50% 0,100% 50%,50% 100%,0 50%)','polygon(50% 0,62% 34%,100% 38%,70% 62%,81% 100%,50% 77%,19% 100%,30% 62%,0 38%,38% 34%)']
function update(){
 poster.style.setProperty('--shape',cuts[inputs.findIndex(input=>input.checked)])
}
inputs.forEach(input=>input.onchange=update)
document.querySelector('button').onclick=()=>{
 inputs[(inputs.findIndex(input=>input.checked)+1)%inputs.length].click()
}