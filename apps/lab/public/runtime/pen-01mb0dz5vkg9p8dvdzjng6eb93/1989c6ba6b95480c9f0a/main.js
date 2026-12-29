const polygon=document.querySelector('polygon'),dots=document.querySelector('g'),size=document.querySelector('input'),button=document.querySelector('button')
let count=3
function draw(){
 const r=Number(size.value)
 dots.replaceChildren()
 const points=Array.from({length:count},(_,i)=>{
 const angle=i*2*Math.PI/count,x=160+Math.sin(angle)*r,y=110-Math.cos(angle)*r
 const dot=document.createElementNS(polygon.namespaceURI,'circle')
 dot.setAttribute('cx',x)
 dot.setAttribute('cy',y)
 dot.setAttribute('r',5)
 dots.append(dot)
 return x+','+y
 })
 polygon.setAttribute('points',points.join(' '))
 button.textContent=(count===10?'삼각형으로':'꼭짓점 추가')+' · 현재 '+count+'개'
}
button.onclick=()=>{count=count===10?3:count+1;draw()}
size.oninput=draw
draw()