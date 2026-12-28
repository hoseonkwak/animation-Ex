const button=document.querySelector('button')
button.onclick=()=>{button.textContent=document.querySelector('svg').classList.toggle('invert')?'시스템 설정으로 복귀':'반대 테마 보기'}