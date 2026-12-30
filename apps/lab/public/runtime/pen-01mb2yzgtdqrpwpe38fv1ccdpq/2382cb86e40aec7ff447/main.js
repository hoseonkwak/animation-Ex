const stage=document.querySelector('main'),button=document.querySelector('button')
button.onclick=()=>{
 const on=stage.classList.toggle('active')
 button.textContent=on?'바깥 영역 기준으로':'안쪽 카드 기준으로'
 document.querySelector('div').firstChild.nodeValue='안쪽 카드 · '+(on?'relative':'static')
}