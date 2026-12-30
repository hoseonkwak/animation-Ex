const stage=document.querySelector('main'),btn=stage.querySelector('button')
btn.onclick=()=>{
 const on=stage.classList.toggle('outer')
 stage.querySelector('output').textContent=on?'article · relative':'section · relative'
 btn.textContent=on?'안쪽 패널만 덮기':'카드 전체 덮기'
}