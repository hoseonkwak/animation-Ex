const stage=document.querySelector('main'),button=document.querySelector('button')
button.onclick=()=>{
 const on=stage.classList.toggle('active')
 button.textContent=on?'수위 낮추기':'수위 높이기'
 const level=on?'83%':'26%'
document.querySelector('div').style.setProperty('--level',level)
document.querySelector('output').textContent=level
}