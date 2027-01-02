const stage=document.querySelector('main'),btn=document.querySelector('button'),grid=document.querySelector('section'),first=grid.firstElementChild,output=document.querySelector('output')
function show(){
 output.textContent= '첫 열 '+first.firstElementChild.offsetWidth+'px · 간격 '+getComputedStyle(first).gap
}
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'좁은 구간으로 이동':'넓은 구간으로 이동'
 show()
}
new ResizeObserver(show).observe(grid)
show()