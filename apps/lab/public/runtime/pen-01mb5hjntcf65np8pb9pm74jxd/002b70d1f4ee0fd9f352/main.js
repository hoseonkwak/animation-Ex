const panel=document.querySelector('main'), toggle=document.querySelector('button')
const title=panel.querySelector('h1'),text=title.textContent
toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'한 문자열로 복원':'글자별 색상 적용'
 if(active){
 title.setAttribute('aria-label',text)
 title.replaceChildren(...Array.from(text,(c,i)=>{
 const span=document.createElement('span')
 span.textContent=c
 span.style.setProperty('--k',i)
 span.setAttribute('aria-hidden','true')
 return span
 }))
}else{
 title.removeAttribute('aria-label')
 title.textContent=text
}
panel.querySelector('output').textContent=active?'aria-label = '+text:'문자열 하나'
}