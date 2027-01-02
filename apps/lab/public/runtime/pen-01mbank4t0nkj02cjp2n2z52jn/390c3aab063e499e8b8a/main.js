const stage=document.querySelector('main'),btn=document.querySelector('button'),grid=document.querySelector('section'),first=grid.firstElementChild,output=document.querySelector('output')
function show(){
 output.textContent=grid.offsetWidth+'px · '+(getComputedStyle(first).getPropertyValue('--ink')||'기본색 #f6ce78')
}
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'기본값으로 돌아가기':'기준 폭 넘기기'
 show()
}
new ResizeObserver(show).observe(grid)
show()