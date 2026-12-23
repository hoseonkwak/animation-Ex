const svg=document.querySelector('svg')
const button=document.querySelector('button')
button.onclick=()=>{
 const active=button.getAttribute('aria-pressed')!=='true'
 button.setAttribute('aria-pressed',String(active))
 button.textContent=active?'계속 재생':'멈춰서 비교'
 if(active)svg.pauseAnimations();else svg.unpauseAnimations();svg.dataset.paused=String(svg.animationsPaused())
}