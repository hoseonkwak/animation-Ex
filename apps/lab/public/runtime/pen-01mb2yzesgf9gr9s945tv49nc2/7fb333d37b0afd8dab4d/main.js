const stage=document.querySelector('main'),button=document.querySelector('button')
button.onclick=()=>{
 const on=stage.classList.toggle('active')
 button.textContent=on?'구멍 메우기':'종이 오려내기'
 
}