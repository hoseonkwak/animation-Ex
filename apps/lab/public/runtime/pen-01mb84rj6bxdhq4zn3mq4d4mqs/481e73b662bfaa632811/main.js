const stage=document.querySelector('main'),grid=stage.querySelector('section'),control=stage.querySelector('button')
function update(){
 const changed=stage.classList.contains('changed')
 const label=changed?'행 시작점 1 · 3 · 5':'행 시작점 자동'
 stage.querySelector('output').textContent=label
}
control.onclick=()=>{
 const changed=stage.classList.toggle('changed')
 control.textContent=changed?'행 자동 배치':'두 줄씩 묶어 배치'
 control.setAttribute('aria-pressed',String(changed))
 
 update()
}
new ResizeObserver(update).observe(grid)
update()