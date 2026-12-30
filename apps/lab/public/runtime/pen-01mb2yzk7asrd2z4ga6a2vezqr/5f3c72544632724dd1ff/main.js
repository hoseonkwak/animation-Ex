const stage=document.querySelector('main'),btn=stage.querySelector('button')
const range=stage.querySelector('input')
range.oninput=()=>{
 stage.querySelector('div').style.setProperty('--w',range.value+'px')
 stage.querySelector('output').textContent=range.value+'px'
 btn.textContent=range.value>70?'좁은 무늬로 변경':'넓은 무늬로 변경'
}
btn.onclick=()=>{range.value=range.value>70?48:96;range.oninput();stage.classList.add('adjusted')}