const stage=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const changed=stage.classList.toggle('active')
 control.textContent=changed?'자식의 그림자만 보기':'부모에 그림자 적용'
 control.setAttribute('aria-pressed',String(changed))
 stage.querySelector('output').textContent=changed?'부모 · drop-shadow':'자식 · box-shadow'
}