const main=document.querySelector('main'),btn=main.querySelector('button')
btn.onclick=()=>{
 const on=main.classList.toggle('on')
 btn.setAttribute('aria-pressed',String(on))
 btn.textContent=on?'원래 비율로 맞추기':'칸 가득 늘리기'
 main.querySelector('output').textContent=on?'object-fit: fill':'object-fit: contain'
}