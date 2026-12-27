const pane=document.querySelector('section'),button=document.querySelector('button')
pane.querySelectorAll('a').forEach(link=>link.onclick=e=>{
 e.preventDefault()
 pane.querySelector('output').textContent=link.textContent+' · '+(link.matches('a[href^="https:"]')?'외부 주소':'문서 내 주소')
})
button.onclick=()=>{button.textContent=pane.classList.toggle('outside')?'전체 표시하기':'외부 링크만 표시하기'}