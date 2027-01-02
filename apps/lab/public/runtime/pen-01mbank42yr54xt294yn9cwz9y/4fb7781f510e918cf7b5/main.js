const panel=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const active=panel.classList.toggle('active')
 control.textContent=active?'도형 여백 빼기':'도형 여백 넣기'
 control.setAttribute('aria-pressed',String(active))
 panel.querySelector('output').textContent='shape-margin: '+(active?22:0)+'px'
}