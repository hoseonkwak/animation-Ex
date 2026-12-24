const svg=document.querySelector('svg')
const [step,play]=document.querySelectorAll('button')
const statusText=document.querySelector('output')
let current=0
step.onclick=()=>{
  svg.pauseAnimations()
  current=current%4+1
  svg.setCurrentTime((current-0.2)*0.55)
  statusText.textContent=current+'단계 / 4단계'
  play.disabled=!svg.animationsPaused()
  svg.dataset.step=String(current)
}
play.onclick=()=>{
  svg.unpauseAnimations()
  play.disabled=true
  statusText.textContent='자동 반복'
  delete svg.dataset.step
  current=0
}