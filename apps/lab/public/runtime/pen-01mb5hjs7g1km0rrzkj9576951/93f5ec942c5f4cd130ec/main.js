const stage=document.querySelector('main'),control=stage.querySelector('button')

control.onclick=()=>{
 const active=stage.classList.toggle('changed')
 control.setAttribute('aria-pressed',String(active))
 control.textContent=active?'사진을 왼쪽으로':'사진을 오른쪽으로'
 
}