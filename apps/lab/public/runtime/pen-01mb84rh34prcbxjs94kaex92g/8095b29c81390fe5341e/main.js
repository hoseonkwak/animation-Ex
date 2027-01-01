const stage=document.querySelector('main'),grid=stage.querySelector('section'),control=stage.querySelector('button')
function update(){
 const changed=stage.classList.contains('changed')
 const label=changed?'0.2fr × 3':'0.5fr × 3'
 stage.querySelector('output').textContent=label + ' · 남는 폭 ' + Math.round(grid.getBoundingClientRect().right-grid.lastElementChild.getBoundingClientRect().right) + 'px'
}
control.onclick=()=>{
 const changed=stage.classList.toggle('changed')
 control.textContent=changed?'열마다 0.5fr 적용':'열마다 0.2fr 적용'
 control.setAttribute('aria-pressed',String(changed))
 
 update()
}
new ResizeObserver(update).observe(grid)
update()