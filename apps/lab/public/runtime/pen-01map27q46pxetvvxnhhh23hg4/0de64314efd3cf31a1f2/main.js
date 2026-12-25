const tiles=document.querySelectorAll('button')
for(const tile of tiles){
 tile.setAttribute('aria-pressed','false')
 tile.onpointerenter=(e)=>{if(e.pointerType==='mouse')for(const t of tiles)if(t!==tile)t.setAttribute('aria-pressed','false')}
 tile.onclick=()=>{
  const pick=tile.getAttribute('aria-pressed')==='false'
  for(const t of tiles)t.setAttribute('aria-pressed',String(t===tile&&pick))
 }
}