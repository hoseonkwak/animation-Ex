const main=document.querySelector('main')
const button=document.querySelector('button')
for(let i=0;i<19;i++){
 const bar=document.createElement('i')
 bar.style.setProperty('--i',i)
 main.querySelector('section').append(bar)
}
button.onclick=()=>{
 const still=main.classList.toggle('still')
 main.style.setProperty('--state',still?'paused':'running')
 button.textContent=still?'이어서 재생':'파동 멈추기'
}
button.hidden=false