const button=document.querySelector('button')
button.onclick=()=>{
 const expanded=document.querySelector('h2').classList.toggle('expanded')
 button.setAttribute('aria-expanded',expanded)
 button.textContent=expanded?'한 줄로 줄이기':'제목 전체 보기'
}