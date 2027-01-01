const stage=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'제목 위로 옮기기':'제목 아래로 옮기기'
 
}