const main=document.querySelector('main'),btn=main.querySelector('button')
btn.onclick=()=>{
 const on=main.classList.toggle('on')
 btn.setAttribute('aria-pressed',String(on))
 btn.textContent=on?'바깥 여백 복원':'외곽선까지 맞추기'
 main.querySelector('output').textContent=on?'margin-inline: -14px':'margin-inline: 0'
}