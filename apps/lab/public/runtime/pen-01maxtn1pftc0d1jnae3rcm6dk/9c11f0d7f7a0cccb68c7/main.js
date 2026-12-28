const grid=document.querySelector('section')
const heights=[16,7,11,8,15,6,10,5,13]
const tiles=heights.map((size,i)=>{
 const tile=document.createElement('div')
 tile.textContent=String(i+1).padStart(2,'0')
 tile.style.setProperty('--tile',['#d4b9ff','#fb956e','#abedba','#f7d673'][i%4])
 grid.append(tile)
 return tile
})
function arrange(){
 const step=(grid.clientHeight-16)/44
 const columns=[0,0,0]
 tiles.forEach((tile,i)=>{
   const compact=grid.classList.contains('compact')
   const column=compact?columns.indexOf(Math.min(...columns)):i%3
   const top=compact?columns[column]:[0,16*step+8,31*step+16][Math.floor(i/3)]
   tile.style.left=column*(grid.clientWidth+8)/3+'px'
   tile.style.top=top+'px'
   tile.style.height=heights[i]*step+'px'
   columns[column]=top+heights[i]*step+8
 })
}
arrange()
new ResizeObserver(arrange).observe(grid)
document.querySelector('button').onclick=e=>{
 e.currentTarget.textContent=grid.classList.toggle('compact')?'행 맞추기':'빈 공간 채우기'
 arrange()
}