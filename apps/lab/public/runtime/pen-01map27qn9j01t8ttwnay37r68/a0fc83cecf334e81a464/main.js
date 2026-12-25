const control=document.querySelector('button')
control.onclick=()=>{
 const active=control.getAttribute('aria-checked')==='false'
 control.setAttribute('aria-checked',String(active))
 control.querySelector('span').textContent=active?'켜짐':'꺼짐'
}