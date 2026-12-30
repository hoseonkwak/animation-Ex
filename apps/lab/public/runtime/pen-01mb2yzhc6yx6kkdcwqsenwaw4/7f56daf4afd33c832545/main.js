const sea=document.querySelector('div'),button=document.querySelector('button')
sea.onscroll=()=>{
 sea.style.setProperty('--d',sea.scrollTop*.55+'px')
 sea.classList.toggle('deep',sea.scrollTop>240)
 button.textContent=sea.scrollTop>240?'수면으로 돌아가기':'깊이 잠수하기'
}
button.onclick=()=>{sea.scrollTop=sea.scrollTop>240?0:480}