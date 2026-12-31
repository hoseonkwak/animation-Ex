const panel=document.querySelector('main'), toggle=document.querySelector('button')
const inputs=[...panel.querySelectorAll('input')],rows=panel.querySelectorAll('div')
function draw(){
const [a,b]=inputs.map(input=>Math.max(1,Math.min(10,Math.round(Number(input.value)||1))))
const marks=[...new Set([0,...Array.from({length:a},(_,i)=>(i+1)*b),...Array.from({length:b},(_,i)=>(i+1)*a)])].sort((x,y)=>x-y)
const widths=marks.slice(1).map((n,i)=>(n-marks[i])+'fr').join(' ')
const open=panel.classList.contains('changed')
rows.forEach((row,i)=>{
 const n=[a,b,open?marks.length-1:0][i]
 row.style.gridTemplateColumns=i===2?widths:'repeat('+n+',1fr)'
 row.replaceChildren(...Array.from({length:n},()=>document.createElement('i')))
})
panel.querySelector('output').textContent=open?widths:a+'열 + '+b+'열'
}
inputs.forEach(input=>input.oninput=draw)
draw()
toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'결과 접기':'두 격자 합치기'
 draw()
}