const stage=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const changed=stage.classList.toggle('active')
 control.textContent=changed?'넘친 내용 보기':'카드 안에서 스크롤'
 control.setAttribute('aria-pressed',String(changed))
 const card=stage.querySelector('article')
card.scrollTop=changed?card.scrollHeight:0
stage.querySelector('output').textContent=changed?'overflow: auto':'overflow: visible'
}