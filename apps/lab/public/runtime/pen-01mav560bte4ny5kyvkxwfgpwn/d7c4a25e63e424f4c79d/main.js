const stage=document.querySelector('main'), control=document.querySelector('button')
const frame=document.querySelector('section')
new ResizeObserver(([entry])=>frame.style.setProperty('--zoom',entry.contentRect.width/500)).observe(frame)
control.onclick=()=>{
 const changed=stage.classList.toggle('alternate')
 control.textContent=changed?'전체 너비로 복원':'너비를 60%로 줄이기'
 control.setAttribute('aria-pressed', String(changed))
}