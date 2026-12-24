const colors=new Map([['봄','#4ee2b2'],['여름','#ff7ba7'],['가을','#ffae49'],['겨울','#76adff']])
const chart=document.querySelector('svg')
const legend=document.querySelector('nav')
const samples={여름:[23,21,24,29,32,31,26,24],겨울:[-3,-6,-4,1,5,4,0,-3],가을:[14,12,13,18,23,21,17,15],봄:[9,6,11,17,16,14,12,10]}
for(const [season,color] of colors){
 const line=document.createElementNS(chart.namespaceURI,'polyline')
 line.setAttribute('stroke',color)
 line.setAttribute('points',samples[season].map((t,i)=>(9+i*46)+','+(139-t*3.8)).join(' '))
 chart.append(line)
 const button=document.createElement('button')
 button.textContent=season
 button.style.setProperty('--color',color)
 button.setAttribute('aria-pressed','false')
 button.onclick=()=>{
  const active=!line.classList.contains('focus')
  for(const l of chart.children)l.classList.toggle('focus',active&&l===line)
  for(const b of legend.children)b.setAttribute('aria-pressed',String(active&&b===button))
 }
 legend.append(button)
}