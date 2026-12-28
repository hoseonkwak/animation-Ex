const cards=document.querySelector('section'),button=document.querySelector('button')
button.onclick=()=>{button.textContent=cards.classList.toggle('layered')?'레이어 밖에서 덮어쓰기':'기본 스타일을 레이어에 넣기'}