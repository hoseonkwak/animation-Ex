const button=document.querySelector('button')
button.onclick=()=>{
 const open=document.querySelector('main').classList.toggle('open')
 button.setAttribute('aria-expanded',String(open))
 button.textContent=open?'설명 접기 －':'설명 펼치기 ＋'
}