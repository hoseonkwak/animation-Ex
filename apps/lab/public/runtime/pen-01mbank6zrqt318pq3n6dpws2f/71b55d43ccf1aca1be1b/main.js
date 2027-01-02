const stage=document.querySelector('main'),btn=document.querySelector('button'),grid=document.querySelector('section'),first=grid.firstElementChild,output=document.querySelector('output')
function show(){
 output.textContent='배경 끝선 '+getComputedStyle(grid,'::after').gridColumnEnd
}
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'열 안으로 되돌리기':'배경을 끝까지 늘리기'
 show()
}
new ResizeObserver(show).observe(grid)
show()