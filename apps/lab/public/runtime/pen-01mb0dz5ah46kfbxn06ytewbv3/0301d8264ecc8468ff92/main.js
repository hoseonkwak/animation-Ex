const page=document.querySelector('main'),button=document.querySelector('button')
button.onclick=()=>{
 const changed=page.classList.toggle('changed')
 button.textContent=changed?'화면 폭 넓히기':'화면 폭 좁히기'
}