const words=document.querySelectorAll('button')
words.forEach(word=>word.onclick=()=>{
 const active=word.getAttribute('aria-pressed')!=='true'
 words.forEach(w=>w.setAttribute('aria-pressed',String(active&&w===word)))
 document.querySelector('p').textContent=active?'밑줄 고정 · '+word.textContent:'단어를 눌러 밑줄을 고정하세요'
})