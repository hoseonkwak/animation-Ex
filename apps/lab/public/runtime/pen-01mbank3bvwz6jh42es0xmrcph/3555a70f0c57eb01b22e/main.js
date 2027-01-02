const main=document.querySelector('main'),btn=main.querySelector('button')
btn.onclick=()=>{
 const on=main.classList.toggle('on')
 btn.setAttribute('aria-pressed',String(on))
 btn.textContent=on?'처음 좌표로 이동':'오른쪽 아래로 이동'
 main.querySelector('output').textContent=on?'A · 5열 3행':'A · 1열 1행'
}