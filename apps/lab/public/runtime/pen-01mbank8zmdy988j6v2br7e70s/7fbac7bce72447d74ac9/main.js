const panel=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const active=panel.classList.toggle('active')
 control.textContent=active?'처음 색으로':'기준색 바꾸기'
 control.setAttribute('aria-pressed',String(active))
 panel.querySelector('output').textContent=active?'104° · 254° · 314°':'18° · 168° · 228°'
}