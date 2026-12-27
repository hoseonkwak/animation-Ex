const button=document.querySelector('button')
button.onclick=()=>{
 const packed=document.querySelector('section').classList.toggle('packed')
 document.querySelector('h2').textContent=packed?'여섯 칸으로 정리':'빈 셀 두 곳'
 button.textContent=packed?'빈 칸 표시':'빈 칸 숨기기'
}