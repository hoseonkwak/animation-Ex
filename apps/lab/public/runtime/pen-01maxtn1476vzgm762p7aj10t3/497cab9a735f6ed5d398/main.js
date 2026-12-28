const card=document.querySelector('article')
function measure(){
 const style=getComputedStyle(card)
 document.querySelector('output').textContent='위아래 '+style.paddingTop+' · 좌우 '+Math.round(parseFloat(style.paddingLeft))+'px'
}
new ResizeObserver(measure).observe(card)
document.querySelector('button').onclick=e=>{
 e.currentTarget.textContent=card.classList.toggle('wide')?'좌우 여백 줄이기':'좌우 여백 늘리기'
 measure()
}