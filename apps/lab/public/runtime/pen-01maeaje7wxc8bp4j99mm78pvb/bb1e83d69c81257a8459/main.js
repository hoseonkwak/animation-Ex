const paper=document.querySelector('figure')
document.querySelector('button').onclick=e=>{e.currentTarget.textContent=paper.classList.toggle('light')?'스크린 → 곱하기':'곱하기 → 스크린'}