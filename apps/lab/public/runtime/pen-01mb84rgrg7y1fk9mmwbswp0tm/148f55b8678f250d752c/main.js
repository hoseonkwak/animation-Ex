const stage=document.querySelector('main'),grid=stage.querySelector('section'),control=stage.querySelector('button')
function update(){
 const changed=stage.classList.contains('changed')
 const label=changed?'B · F  order: -1':'B · F  order: 0'
 stage.querySelector('output').textContent=label
}
control.onclick=()=>{
 const changed=stage.classList.toggle('changed')
 control.textContent=changed?'기본 순서로 복원':'B와 F의 순서 앞당기기'
 control.setAttribute('aria-pressed',String(changed))
 
 update()
}
new ResizeObserver(update).observe(grid)
update()