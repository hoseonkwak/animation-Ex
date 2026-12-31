const stage=document.querySelector('main'),control=stage.querySelector('button')

control.onclick=()=>{
 const active=stage.classList.toggle('changed')
 control.setAttribute('aria-pressed',String(active))
 control.textContent=active?'순서대로 채우기':'앞쪽 빈칸 채우기'
 stage.querySelector('output').textContent=active?'grid-auto-flow: row dense':'grid-auto-flow: row'
}