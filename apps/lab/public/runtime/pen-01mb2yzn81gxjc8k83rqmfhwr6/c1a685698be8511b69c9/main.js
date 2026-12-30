const stage=document.querySelector('main'),btn=stage.querySelector('button')
btn.onclick=()=>{
 const on=stage.classList.toggle('tall')
 stage.querySelector('output').textContent=on?'height: 280px':'height: 200px'
 btn.textContent=on?'열 높이 줄이기':'열 높이 늘리기'
}