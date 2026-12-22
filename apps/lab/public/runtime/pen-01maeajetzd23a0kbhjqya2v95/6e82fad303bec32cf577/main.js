const stripes=document.querySelector('article')
document.querySelector('button').onclick=()=>stripes.classList.toggle('cross')
document.querySelector('input').oninput=e=>stripes.style.setProperty('--w',e.target.value+'px')