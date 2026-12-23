const hint=document.querySelector('#hint')
hint.showPopover()
document.querySelector('button').onclick=event=>{
 event.preventDefault()
 const above=hint.classList.toggle('above')
 hint.textContent=above?'top　↖':'bottom　↘'
}