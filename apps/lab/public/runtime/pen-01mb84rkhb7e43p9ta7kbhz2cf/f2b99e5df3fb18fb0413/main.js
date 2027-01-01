const stage=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'8열로 되돌리기':'12열로 펼치기'
 stage.querySelector('output').textContent=active?'12열':'8열'
}