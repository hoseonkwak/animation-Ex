const stage=document.querySelector('main'),btn=document.querySelector('button'),grid=document.querySelector('section'),first=grid.firstElementChild,output=document.querySelector('output')
function show(){
 output.textContent= '여백 '+first.offsetWidth+'px · 본문 한 열 '+first.nextElementSibling.offsetWidth+'px'
}
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'줄여 보기':'전체 폭으로 늘리기'
 show()
}
new ResizeObserver(show).observe(grid)
show()