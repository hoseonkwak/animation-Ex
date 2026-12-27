const button=document.querySelector('button')
button.onclick=()=>{
 const grid=document.querySelector('section').classList.toggle('grid')
 document.querySelector('h2').textContent=grid?'Grid':'Flex'
 button.textContent=grid?'Flex로 비교':'Grid로 비교'
}