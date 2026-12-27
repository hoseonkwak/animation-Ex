const flower=document.querySelector('section'),button=document.querySelector('button')
function draw(count){
 const layers=['radial-gradient(circle,#ffec9a 0 14%,transparent 14.5%)']
 for(let i=0;i<count;i++){
  const angle='calc(1turn * '+i+' / var(--count))'
  const x='calc(50% + var(--radius) * cos('+angle+'))'
  const y='calc(50% + var(--radius) * sin('+angle+'))'
  layers.push('radial-gradient(circle var(--size) at '+x+' '+y+',#ffba6c,#ff6586aa 96%,transparent 100%)')
 }
 flower.style.backgroundImage=layers.join(',')
}
button.onclick=()=>{
 const dense=flower.classList.toggle('dense')
 draw(dense?9:6)
 button.textContent=dense?'꽃잎 6장으로 바꾸기':'꽃잎 9장으로 바꾸기'
}
draw(6)