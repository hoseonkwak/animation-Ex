const frame=document.querySelector('section')
new ResizeObserver(()=>{
 document.querySelector('output').textContent=frame.offsetWidth+' × '+frame.offsetHeight+' px'
}).observe(frame)
document.querySelector('button').onclick=e=>{
 const auto=frame.classList.toggle('auto')
 frame.querySelector('strong').textContent=auto?'내용에 맞춤':'3 : 2'
 e.currentTarget.textContent=auto?'비율 적용하기':'미지원 상태 보기'
}