const box=document.querySelector('section'),button=document.querySelector('button')
for(const place of ['호수 공원','야외 극장','유리 온실','미술관','수목원','도서관','전망대','천문대']){
 const line=document.createElement('label'),input=document.createElement('input')
 input.type='checkbox'
 input.checked=place==='야외 극장'
 line.append(input,place)
 box.append(line)
}
button.onclick=()=>{
 const open=box.clientHeight<Math.min(innerHeight*.6,384)-1
 box.style.height=open?'384px':'144px'
 box.scrollTop=0
}
new ResizeObserver(()=>{
 const full=box.clientHeight>=Math.min(innerHeight*.6,384)-1
 button.textContent=full?'목록 접기':'목록 펼치기'
 box.classList.toggle('full',full)
}).observe(box)