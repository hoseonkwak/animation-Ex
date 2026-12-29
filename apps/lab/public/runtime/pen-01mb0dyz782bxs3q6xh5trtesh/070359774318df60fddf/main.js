const layers=document.querySelector('div')
document.querySelector('button').onclick=e=>{
 const offset=layers.classList.toggle('offset')
 document.querySelector('output').textContent=offset?'16 px × 16 px':'0 px × 0 px'
 e.currentTarget.textContent=offset?'두 잉크 포개기':'두 번째 잉크 엇갈리기'
}