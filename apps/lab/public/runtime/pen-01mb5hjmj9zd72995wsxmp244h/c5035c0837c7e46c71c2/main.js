const panel=document.querySelector('main'), toggle=document.querySelector('button')
const measure=()=>document.querySelector('output').textContent=Array.from(document.querySelectorAll('li'),x=>x.offsetWidth+'px').join(' / ')
measure()
window.addEventListener('resize',measure)
toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'내용에 맞추기':'같은 폭으로 맞추기'
 measure()
}