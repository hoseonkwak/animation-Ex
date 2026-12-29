const page=document.querySelector('main'),button=document.querySelector('button')
button.onclick=()=>{
 const changed=page.classList.toggle('changed')
 button.textContent=changed?'풍경 전체 보기':'글자로 잘라내기'
}