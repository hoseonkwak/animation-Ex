const stage=document.querySelector('main'),btn=document.querySelector('button'),grid=document.querySelector('section'),first=grid.firstElementChild,output=document.querySelector('output')
function show(){
 output.textContent=getComputedStyle(grid).alignItems+' · '+first.offsetWidth+' × '+first.offsetHeight+'px'
}
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'행 높이까지 늘리기':'위쪽에 맞춰 비율 유지'
 show()
}
new ResizeObserver(show).observe(grid)
show()