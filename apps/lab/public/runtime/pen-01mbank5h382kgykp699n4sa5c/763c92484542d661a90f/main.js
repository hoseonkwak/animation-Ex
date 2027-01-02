const stage=document.querySelector('main'),btn=document.querySelector('button'),grid=document.querySelector('section'),first=grid.firstElementChild,output=document.querySelector('output')
function show(){
 output.textContent=first.offsetWidth+' × '+first.offsetHeight+'px · 간격 '+getComputedStyle(grid).columnGap
}
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'간격 좁히기':'칸 간격 넓히기'
 show()
}
new ResizeObserver(show).observe(grid)
show()