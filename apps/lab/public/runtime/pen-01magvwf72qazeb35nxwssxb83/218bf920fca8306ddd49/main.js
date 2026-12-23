const word=document.querySelector('h1')
const letters=[...word.textContent]
word.textContent=''
letters.forEach((letter,i)=>{
 const el=document.createElement('span')
 el.textContent=letter
 const sign=i%2?1:-1
 el.style.setProperty('--x',(Math.random()-.5)*.04+'em')
 el.style.setProperty('--y',sign*(.018+Math.random()*.023)+'em')
 el.style.setProperty('--r',sign*(1+Math.random()*2)+'deg')
 el.style.setProperty('--alpha',.81+Math.random()*.19)
 word.append(el)
})
const button=document.querySelector('button')
button.onclick=()=>{
 const active=button.getAttribute('aria-pressed')!=='true'
 button.setAttribute('aria-pressed',String(active))
 button.textContent=active?'원래 배치':'글자 정렬'
 word.parentElement.classList.toggle('aligned',active)
}