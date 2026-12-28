const print=document.querySelector('section'),button=document.querySelector('button')
for(let i=0;i<16;i++){
 const row=document.createElement('i')
 row.style.color='hsl('+(335-i*11)+' 72% 42%)'
 row.style.setProperty('--r',(94-i*5)+'%')
 print.append(row)
}
button.onclick=()=>{button.textContent=print.classList.toggle('fine')?'망점 간격 넓히기':'망점 간격 좁히기'}