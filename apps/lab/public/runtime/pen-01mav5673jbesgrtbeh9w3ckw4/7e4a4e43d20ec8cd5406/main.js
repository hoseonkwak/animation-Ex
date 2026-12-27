const pane=document.querySelector('section'),toggle=document.querySelector('button')
for(let i=0;i<24;i++)pane.append(document.createElement('i'))
toggle.onclick=()=>{
 const off=pane.classList.toggle('matte')
 toggle.setAttribute('aria-pressed',String(off))
 toggle.textContent=off?'반사광 켜기':'반사광 끄기'
}