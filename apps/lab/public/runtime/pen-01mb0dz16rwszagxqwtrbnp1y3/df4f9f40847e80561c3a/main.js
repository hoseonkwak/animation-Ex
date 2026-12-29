const modal=document.querySelector('dialog')
const opener=document.querySelector('article button')
opener.onclick=()=>{
 modal.returnValue=''
 modal.showModal()
}
modal.onclose=()=>{
 document.querySelector('output').textContent=modal.returnValue||'창 닫음'
 opener.focus()
}