const area=document.querySelector('div'), dots=document.querySelectorAll('i'), out=document.querySelector('output')
function plot(x,y){
 for(const dot of dots){dot.style.left=x*100+'%';dot.style.top=y*100+'%'}
 out.dataset.position=String(Math.round(1000*x));out.textContent=Math.round(1000*x)+', '+Math.round(600*y)+' → '+Math.round(250*x)+', '+Math.round(150*y)
}
area.onpointermove=e=>{const r=area.getBoundingClientRect();plot((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}
let right=false
document.querySelector('button').onclick=()=>{right=!right;plot(right ? .84:.24,right ? .24:.7)}
plot(.24,.7)