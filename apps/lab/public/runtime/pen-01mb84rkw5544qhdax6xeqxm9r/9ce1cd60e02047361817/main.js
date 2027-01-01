const stage=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'A 줄이기':'A 늘리기'
 stage.querySelector('output').textContent=active?'A 끝선 8 · B 시작선 10':'A 끝선 4 · B 시작선 6'
}