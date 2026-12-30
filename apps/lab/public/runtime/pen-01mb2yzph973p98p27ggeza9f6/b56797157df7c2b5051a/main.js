const stage=document.querySelector('main'),btn=stage.querySelector('button')
const input=stage.querySelector('input'),ring=stage.querySelector('div')
input.oninput=()=>{
 const letters=Array.from(input.value)
 ring.style.setProperty('--n',letters.length)
 ring.replaceChildren(...letters.map((c,index)=>{
 const el=document.createElement('i')
 el.textContent=c;el.style.setProperty('--k',index)
 return el
 }))
}
input.oninput()
btn.onclick=()=>{btn.textContent=stage.classList.toggle('inner')?'바깥쪽으로 글자 돌리기':'안쪽으로 글자 돌리기'}