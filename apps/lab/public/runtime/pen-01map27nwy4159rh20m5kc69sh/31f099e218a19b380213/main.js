const panel=document.querySelector('section'), control=document.querySelector('button')
const palette=['#114473','#366eac','#73a1c9','#bfdaed','#f9d7b5','#ee9870','#d34e3f','#992642']
for(let n=0;n<=100;n++)panel.append(document.createElement('i'))
function draw(bins){
 panel.dataset.bins=bins
 ;[...panel.children].forEach((bar,n)=>{
   const value=(n-50)*.012+.27*Math.cos(n*3)+.19*Math.sin(n*1.4)
   const group=Math.floor((value+1.1)*bins/2.2)
   bar.style.backgroundColor=palette[Math.round(group*7/(bins-1))]
 })
 document.querySelector('output').textContent='색상 '+bins+'구간'
 control.textContent=bins===8?'구간 줄이기':'구간 늘리기'
}
control.onclick=()=>draw(panel.dataset.bins==='8'?2:8)
draw(8)