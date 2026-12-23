const control=document.querySelector('button')
control.onclick=()=>{
 const open=control.getAttribute('aria-expanded')==='false'
 control.setAttribute('aria-expanded',String(open))
 document.querySelector('aside').inert=!open
}