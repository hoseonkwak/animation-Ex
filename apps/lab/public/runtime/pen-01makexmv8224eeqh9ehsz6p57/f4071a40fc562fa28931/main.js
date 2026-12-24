const b=document.querySelector('button'),input=matchMedia('(hover:hover) and (pointer:fine)')
function show(){document.querySelector('small').textContent=input.matches?'마우스로 미리보기':'터치로 펼치기'}
input.addEventListener('change',show)
show()
b.onclick=()=>{const pin=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(pin));document.querySelector('p').textContent=pin?'고정됨 · 눌러서 해제':'눌러서 고정'}