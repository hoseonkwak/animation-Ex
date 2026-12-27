const p=document.querySelector('p'),button=document.querySelector('button')
if(!CSS.supports('top:anchor(--one top)')){
 const article=document.querySelector('article')
 const place=()=>document.querySelectorAll('aside').forEach((label,i)=>{
  label.style.top=article.querySelectorAll('b')[i].offsetTop+'px'
  if(i)label.style.left=(article.offsetLeft+article.offsetWidth)+'px'
  else label.style.right=(article.offsetParent.clientWidth-article.offsetLeft)+'px'
 })
 new ResizeObserver(place).observe(article)
}
button.onclick=()=>{p.hidden=!p.hidden;button.textContent=p.hidden?'중간 문단 펼치기':'중간 문단 접기'}