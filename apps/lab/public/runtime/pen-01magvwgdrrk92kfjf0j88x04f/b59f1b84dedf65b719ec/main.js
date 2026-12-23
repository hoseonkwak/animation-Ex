const stage=document.querySelector('main'),button=document.querySelector('button')
document.querySelectorAll('span').forEach((el,n)=>el.style.setProperty('--n',n))
button.onclick=()=>{const sync=stage.classList.toggle('sync');document.querySelector('output').textContent=sync?'글자 간격 0초':'글자 간격 −0.15초';button.textContent=sync?'물결로 뛰기':'동시에 뛰기'}