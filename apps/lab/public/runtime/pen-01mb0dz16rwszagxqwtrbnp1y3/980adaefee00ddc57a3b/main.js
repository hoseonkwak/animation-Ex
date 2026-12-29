const modal=document.querySelector('dialog')
const opener=document.querySelector('article button')
opener.onclick=()=>{
 modal.returnValue=''
 modal.showModal()
}
for(const choice of modal.querySelectorAll('button')){
 choice.onclick=()=>modal.close(choice.value)
}
modal.onclose=()=>{
 document.querySelector('output').textContent=modal.returnValue||'창 닫음'
 opener.focus()
}