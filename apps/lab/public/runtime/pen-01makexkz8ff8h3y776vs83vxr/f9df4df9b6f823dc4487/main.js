const buttons=document.querySelectorAll('button')
for(const button of buttons){
 button.onclick=()=>{
  for(const item of buttons)item.setAttribute('aria-pressed',String(item===button))
  document.querySelector('output').textContent=button.dataset.name
 }
}