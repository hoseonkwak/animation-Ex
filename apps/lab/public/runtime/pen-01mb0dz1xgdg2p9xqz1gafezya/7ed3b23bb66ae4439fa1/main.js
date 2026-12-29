const outer=document.querySelector('div')
const inner=document.querySelector('section')
new ResizeObserver(()=>{
 document.querySelector('output').textContent=outer.offsetWidth+' px × 56.25% ≈ '+inner.offsetHeight+' px'
}).observe(outer)
document.querySelector('button').onclick=e=>{
 e.currentTarget.textContent=outer.classList.toggle('narrow')?'부모 폭 늘리기':'부모 폭 줄이기'
}