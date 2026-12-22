const panel = document.querySelector('main')
const control = panel.querySelector('button')
const box = panel.querySelector('.frame')
const extra = panel.querySelector('.agenda div:last-child')
const note = panel.querySelector('p')
function measure(){
 box.style.height = box.firstElementChild.offsetHeight + 4 + 'px'
}
measure()
let stage = 0
control.onclick = () => {
 stage = (stage+1)%3
 extra.hidden = stage===0
 if(stage!==1)measure()
 control.textContent = ['새 일정 추가','높이 다시 측정','처음으로'][stage]
 note.textContent = ['현재 일정 2개에 맞춘 높이입니다.','세 번째 일정이 잘려 있습니다. 높이를 다시 측정해 보세요.','세 번째 일정까지 모두 표시됩니다.'][stage]
}
window.addEventListener('resize',()=>{if(stage!==1)measure()})