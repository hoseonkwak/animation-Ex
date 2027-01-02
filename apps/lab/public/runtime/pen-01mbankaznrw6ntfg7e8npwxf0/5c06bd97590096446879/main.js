const main=document.querySelector('main'),btn=main.querySelector('button')
btn.onclick=()=>{
 const on=main.classList.toggle('on')
 btn.setAttribute('aria-pressed',String(on))
 btn.textContent=on?'양옆에 공간 나누기':'카드 사이로 공간 모으기'
 main.querySelector('output').textContent=on?'justify-content: space-between':'justify-content: space-around'
}