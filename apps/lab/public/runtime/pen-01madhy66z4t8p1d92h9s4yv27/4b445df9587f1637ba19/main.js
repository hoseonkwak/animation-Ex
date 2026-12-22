const keys=[...document.querySelectorAll('button')];let step=0,last=0,wait
 function show(el){keys.forEach(key=>key.classList.toggle('show',el===key))}
 const preview=setInterval(()=>show(keys[step++%3]),700)
 for(const el of keys){
 function open(){clearInterval(preview);clearTimeout(wait);wait=setTimeout(()=>show(el),performance.now()-last<550?0:350)}
 function hide(){last=performance.now();clearTimeout(wait);show(null)}
 el.onpointerenter=el.onfocus=open;el.onpointerleave=el.onblur=hide;el.onclick=()=>show(el)}