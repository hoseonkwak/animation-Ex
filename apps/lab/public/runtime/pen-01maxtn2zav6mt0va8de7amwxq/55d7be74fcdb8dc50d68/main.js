const sheet=document.querySelector('section')
const title=sheet.querySelector('h1')
function update(){
 const width=getComputedStyle(sheet).getPropertyValue('--fluid')
 sheet.querySelector('code').textContent='clamp(1.5rem, 1rem + '+width+', 5rem)'
 document.querySelector('output').textContent='실제 크기 '+parseFloat(getComputedStyle(title).fontSize).toFixed(1)+'px'
}
new ResizeObserver(update).observe(title)
document.querySelector('button').onclick=e=>{
 e.currentTarget.textContent=sheet.classList.toggle('large')?'화면 너비 비중 줄이기':'화면 너비 비중 늘리기'
 update()
}