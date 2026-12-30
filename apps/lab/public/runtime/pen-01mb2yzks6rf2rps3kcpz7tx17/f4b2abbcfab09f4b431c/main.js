const stage=document.querySelector('main'),btn=stage.querySelector('button')
btn.onclick=()=>{
 const on=stage.classList.toggle('contour')
 stage.querySelector('output').textContent=on?'filter: drop-shadow()':'box-shadow'
 btn.textContent=on?'사각 그림자로 복귀':'윤곽에 그림자 넣기'
}