const motion=matchMedia('(prefers-reduced-motion: reduce)'),button=document.querySelector('button'),main=document.querySelector('main')
function pause(value){main.classList.toggle('paused',value);button.querySelector('span').textContent=value?'움직임 켜기':'움직임 끄기'}
pause(motion.matches)
motion.onchange=e=>pause(e.matches)
button.onclick=()=>{pause(!main.classList.contains('paused'));main.dataset.control=main.classList.contains('paused')?'paused':'playing'}