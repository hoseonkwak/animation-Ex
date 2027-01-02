const main=document.querySelector('main'),btn=main.querySelector('button')
btn.onclick=()=>{
 const on=main.classList.toggle('on')
 btn.setAttribute('aria-pressed',String(on))
 btn.textContent=on?'왼쪽 정렬':'두 장 가운데 정렬'
 main.querySelector('output').textContent=on?'시작선 2 · 4':'시작선 1 · 3'
}