const sample=document.querySelector('.fallback')
document.querySelector('button').onclick=e=>{
 e.currentTarget.textContent=sample.classList.toggle('restored')?'최소 높이 해제':'최소 높이 적용'
}