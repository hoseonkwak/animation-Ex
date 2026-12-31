const stage=document.querySelector('main'),control=stage.querySelector('button')
const last=stage.querySelector('i:last-child')
new ResizeObserver(()=>{stage.querySelector('output').textContent='1fr = '+last.offsetWidth+'px'}).observe(last)
control.onclick=()=>{
 const active=stage.classList.toggle('changed')
 control.setAttribute('aria-pressed',String(active))
 control.textContent=active?'그리드 폭 줄이기':'그리드 폭 늘리기'
 
}