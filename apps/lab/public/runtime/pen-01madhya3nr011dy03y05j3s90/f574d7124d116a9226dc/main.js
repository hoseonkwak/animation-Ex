const pane=document.querySelector('article'),host=document.querySelector('main');let active=true;
 function update(){const t=pane.scrollTop/(pane.scrollHeight-pane.clientHeight); const offset=(pane.querySelector('section').offsetTop-pane.scrollTop)/pane.clientHeight,progress=Math.min(1,Math.max(0,(.8-offset)/.6));host.querySelector('i').style.transform='scaleX('+progress+')';host.querySelector('b').textContent=offset>.8?'진입 전':offset<.2?'통과 완료':Math.round(progress*100)+'%'}
 function stop(){active=false}
 
 for(const type of ['pointerdown','wheel','touchstart','keydown'])host.addEventListener(type,stop,{passive:true});
 pane.addEventListener('scroll',update);update()
 const start=performance.now();function demo(now){if(!active)return;const phase=(now-start)/1100;pane.scrollTop=(.5-.5*Math.cos(phase))*(pane.scrollHeight-pane.clientHeight);requestAnimationFrame(demo)} requestAnimationFrame(demo);