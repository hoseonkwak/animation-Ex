const pane=document.querySelector('article'),host=document.querySelector('main');let active=true;
 function update(){const t=pane.scrollTop/(pane.scrollHeight-pane.clientHeight); host.querySelector('i').style.transform='scaleX('+t+')';host.querySelector('b').classList.toggle('on',t>.35)}
 function stop(){active=false}
 
 for(const type of ['pointerdown','wheel','touchstart','keydown'])host.addEventListener(type,stop,{passive:true});
 pane.addEventListener('scroll',update);update()
 const start=performance.now();function demo(now){if(!active)return;const phase=(now-start)/1100;pane.scrollTop=(.5-.5*Math.cos(phase))*(pane.scrollHeight-pane.clientHeight);requestAnimationFrame(demo)} requestAnimationFrame(demo);