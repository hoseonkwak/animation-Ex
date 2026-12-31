const stage=document.querySelector('main'),control=stage.querySelector('button')

control.onclick=()=>{
 const active=stage.classList.toggle('changed')
 control.setAttribute('aria-pressed',String(active))
 control.textContent=active?'개별 높이로 보기':'부모 행 공유하기'
 
}