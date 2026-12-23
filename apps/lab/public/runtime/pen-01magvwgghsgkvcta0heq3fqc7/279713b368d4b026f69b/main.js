const head=document.querySelector('h1')
head.replaceChildren(...[...head.textContent].map((letter,i)=>{
 const glyph=document.createElement('span')
 glyph.textContent=letter
 glyph.style.cssText='--period:'+(.7+Math.random()*.5)+'s;--delay:'+(-i*.15)+'s;--lift:-'+(.45+Math.random()*.85)+'em;--press:'+(.55+.32*Math.random())
 return glyph
}))
const button=document.querySelector('button')
button.onclick=()=>{
 const active=button.getAttribute('aria-pressed')!=='true'
 button.setAttribute('aria-pressed',String(active))
 button.textContent=active?'자유롭게 뛰기':'균일한 파동'
 head.classList.toggle('regular',active)
}