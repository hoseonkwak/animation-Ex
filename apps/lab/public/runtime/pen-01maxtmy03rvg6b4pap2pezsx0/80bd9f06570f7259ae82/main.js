const grid=document.querySelector('section'),palette=document.querySelector('button'),out=document.querySelector('pre')
const ink=new Set([11,12,18,19,20,21,25,26,28,29,30,33,34,35,36,38,41,42,43,44,45,46,50,51,52,53])
function render(){
 const color=grid.classList.contains('mint')?'#79f4cd':'#ff866d'
 const layers=Array.from(ink,i=>'linear-gradient('+color+' 0 100%) '+(i%8*100/7)+'% '+(Math.floor(i/8)*100/7)+'% / 12.5% 12.5% no-repeat')
 const bg=layers.concat('#353b59').join(',\n')
 grid.style.background=bg
 out.textContent='background: '+bg+';'
 Array.from(grid.children).forEach((cell,i)=>cell.setAttribute('aria-pressed',String(ink.has(i))))
}
for(let i=0;i<64;i++){
 const cell=document.createElement('button')
 cell.setAttribute('aria-label','픽셀 '+(i+1))
 cell.onclick=()=>{if(ink.has(i))ink.delete(i);else ink.add(i);render()}
 grid.append(cell)
}
palette.onclick=()=>{grid.classList.toggle('mint');render()}
render()