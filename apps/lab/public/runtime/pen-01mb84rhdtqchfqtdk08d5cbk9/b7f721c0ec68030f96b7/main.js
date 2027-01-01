const stage=document.querySelector('main'),grid=stage.querySelector('section'),control=stage.querySelector('button')
function update(){
 const changed=stage.classList.contains('changed')
 const label=changed?'마지막 줄 · 한 장':'마지막 줄 · 두 장'
 stage.querySelector('output').textContent=label
}
control.onclick=()=>{
 const changed=stage.classList.toggle('changed')
 control.textContent=changed?'H 카드 추가':'H 카드 빼기'
 control.setAttribute('aria-pressed',String(changed))
 if(changed)grid.lastElementChild.remove();else grid.append(Object.assign(document.createElement('i'),{textContent:'H'}))
 update()
}
new ResizeObserver(update).observe(grid)
update()