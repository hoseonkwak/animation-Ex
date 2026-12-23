const words=document.querySelectorAll('button')
words.forEach((word,i)=>{
 word.style.setProperty('--blur',i===4?'0px':(2+Math.random()*4)+'px')
 word.style.setProperty('--density',i===4?1:.45+Math.random()*.44)
 word.style.setProperty('--size',.8+Math.random()*.28)
 word.onclick=()=>{
  const active=word.getAttribute('aria-pressed')!=='true'
  words.forEach(w=>w.setAttribute('aria-pressed',String(active&&w===word)))
  document.querySelector('p').textContent=active?'초점 고정 · '+word.textContent:'단어를 눌러 초점 고정'
 }
})