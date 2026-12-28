const grid=document.querySelector('div'),btn=document.querySelector('button'),slots=grid.querySelectorAll('i'),tiles=grid.querySelectorAll('b')
function place(){
 tiles.forEach((tile,i)=>{
 const s=slots[i]
 Object.assign(tile.style,{left:s.offsetLeft+'px',top:s.offsetTop+'px',width:s.offsetWidth+'px',height:s.offsetHeight+'px'})
 })
}
if(!CSS.supports('left','anchor(left)')||!CSS.supports('width','anchor-size(width)')){
 place()
 new ResizeObserver(place).observe(slots[0])
}
btn.onclick=()=>{
 const two=grid.classList.toggle('two')
 btn.textContent=two?'세 열로 정렬':'두 열로 정렬'
 btn.setAttribute('aria-pressed',String(two))
}