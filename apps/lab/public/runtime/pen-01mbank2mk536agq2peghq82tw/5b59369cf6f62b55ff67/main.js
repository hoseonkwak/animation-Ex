const panel=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const active=panel.classList.toggle('active')
 control.textContent=active?'원래 색으로':'채널 순환하기'
 control.setAttribute('aria-pressed',String(active))
 panel.querySelector('output').textContent=active?'RGB → GBR':'RGB → RGB'
}