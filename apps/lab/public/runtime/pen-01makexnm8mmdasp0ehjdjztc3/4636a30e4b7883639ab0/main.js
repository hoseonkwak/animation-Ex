const orbit=document.querySelector('section'),b=document.querySelector('button')
for(let i=0;i<48;i++){const tile=document.createElement('i');tile.style.setProperty('--delay',-8*i/48+'s');tile.style.setProperty('--h',177+139*i/48);tile.style.setProperty('--tilt',60*Math.sin(i*Math.PI/12)+'deg');orbit.append(tile)}
b.onclick=()=>{b.textContent=orbit.classList.toggle('flat')?'비스듬히 보기':'위에서 보기'}