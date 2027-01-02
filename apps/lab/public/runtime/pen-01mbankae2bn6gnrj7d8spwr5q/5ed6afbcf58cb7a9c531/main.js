const main=document.querySelector('main'),btn=main.querySelector('button')
btn.onclick=()=>{
 const on=main.classList.toggle('on')
 btn.setAttribute('aria-pressed',String(on))
 btn.textContent=on?'단어 그대로 유지':'단어 안에서 줄바꿈'
 main.querySelector('output').textContent=on?'overflow-wrap: anywhere':'overflow-wrap: normal'
}