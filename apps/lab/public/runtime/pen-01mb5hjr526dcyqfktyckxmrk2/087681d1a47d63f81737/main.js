const stage=document.querySelector('main'),control=stage.querySelector('button')
function measure(){
 const tracks=getComputedStyle(stage.querySelector('section')).gridTemplateColumns.split(' ')
 stage.querySelector('output').textContent='전체 '+tracks.length+'열 · 자동 생성 '+(tracks.length-4)+'열'
}
measure()
control.onclick=()=>{
 const active=stage.classList.toggle('changed')
 control.setAttribute('aria-pressed',String(active))
 control.textContent=active?'두 번째 카드 자동 배치':'두 번째 카드도 1열에서 시작'
 measure()
}