const stage=document.querySelector('main'),btn=stage.querySelector('button')
const board=stage.querySelector('section')
btn.onclick=()=>{
 const notes=[...board.querySelectorAll('i')]
 for(let i=notes.length-1;i>0;i--){
 const j=Math.floor(Math.random()*i)
 ;[notes[i],notes[j]]=[notes[j],notes[i]]
 }
 board.append(...notes)
 board.classList.add('shuffled')
}