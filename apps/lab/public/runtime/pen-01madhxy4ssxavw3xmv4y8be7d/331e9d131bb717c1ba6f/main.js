const pane=document.querySelector('article'),host=document.querySelector('main');let active=true;
 function update(){const t=pane.scrollTop/(pane.scrollHeight-pane.clientHeight); const tip=host.querySelector('b');tip.textContent=t>.95?'위로 ↑':t<.05?'아래로 ↓':'↕ 양방향 이동';tip.classList.add('busy');clearTimeout(tip.timer);tip.timer=setTimeout(()=>tip.classList.remove('busy'),140)}
 function stop(){active=false}
 
 for(const type of ['pointerdown','wheel','touchstart','keydown'])host.addEventListener(type,stop,{passive:true});
 pane.addEventListener('scroll',update);update()
 const start=performance.now();function demo(now){if(!active)return;const phase=(now-start)/1100;pane.scrollTop=(.5-.5*Math.cos(phase))*(pane.scrollHeight-pane.clientHeight);requestAnimationFrame(demo)} requestAnimationFrame(demo);