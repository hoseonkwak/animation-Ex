const link=document.querySelector('main')
document.querySelector('button').onclick=e=>{e.currentTarget.textContent=link.classList.toggle('mark')?'밑줄 지우기':'밑줄 그리기'}