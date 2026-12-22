const chart=document.querySelector('section')
const blue=[45,149,255],ivory=[255,249,195],pink=[252,83,111]
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t))
const scales=[x=>mix(blue,pink,x),x=>x<.5?mix(blue,ivory,2*x):mix(ivory,pink,2*x-1),x=>x<.35?blue:x<.65?ivory:pink]
let index=0
for(let i=0;i<=20;i++){const bar=document.createElement('i');bar.title=String(i*5-50);bar.style.height=45+55*Math.abs(i-10)/10+'%';chart.append(bar)}
function paint(){
 chart.dataset.scale=index
 document.querySelector('h1').textContent=['선형 척도','발산형 척도','임계형 척도'][index]
 Array.from(chart.children).forEach((bar,i)=>bar.style.backgroundColor='rgb('+scales[index](i/20).join(',')+')')
}
paint()
document.querySelector('button').onclick=()=>{index=(index+1)%3;paint()}