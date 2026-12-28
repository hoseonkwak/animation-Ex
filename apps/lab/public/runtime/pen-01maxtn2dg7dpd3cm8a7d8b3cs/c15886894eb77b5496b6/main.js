document.querySelector('button').onclick=e=>{
 const wide=document.querySelector('figure').classList.toggle('bleed')
 e.currentTarget.textContent=wide?'본문 폭으로 맞추기':'그림만 넓히기'
}