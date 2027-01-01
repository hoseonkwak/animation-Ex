const stage=document.querySelector('main'),grid=stage.querySelector('section'),control=stage.querySelector('button')
function update(){
 const changed=stage.classList.contains('changed')
 const label=changed?'좁은 폭':'전체 폭'
 stage.querySelector('output').textContent=label + ' · '+getComputedStyle(grid).gridTemplateColumns.split(' ').length+'열'
}
control.onclick=()=>{
 const changed=stage.classList.toggle('changed')
 control.textContent=changed?'전체 폭 쓰기':'그리드 폭 줄이기'
 control.setAttribute('aria-pressed',String(changed))
 
 update()
}
new ResizeObserver(update).observe(grid)
update()