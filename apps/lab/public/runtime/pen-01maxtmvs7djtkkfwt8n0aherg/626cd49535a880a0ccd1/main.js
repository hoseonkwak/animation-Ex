const stage=document.querySelector('main'),control=document.querySelector('button')
document.querySelector('i').style.background=Array.from({length:18},(_,i)=>{
const a=(i*20)+'deg'
return 'radial-gradient(circle at calc(50% + 23% * cos('+a+')) calc(50% + 34.5% * sin('+a+')),hsl('+i*20+' 95% 58%) 0 8%,transparent 8.5%)'
}).join(',')
control.onclick=()=>{
const active=stage.classList.toggle('alternate')
control.textContent=active?'곱하기로 혼합':'밝게 혼합하기'
control.setAttribute('aria-pressed',String(active))

}