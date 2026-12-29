const main=document.querySelector('main'), button=document.querySelector('button')
const slider=main.querySelector('input')
slider.oninput=event=>{
  const distance=event.target.value+'%'
  main.querySelector('i').style.offsetDistance=distance
  main.querySelector('output').textContent=distance
}
button.onclick=()=>{
  const active=main.classList.toggle('changed')
  button.setAttribute('aria-pressed',String(active))
  button.textContent=active?'출발점으로 이동':'종점까지 이동'
  slider.value=active?100:0
slider.dispatchEvent(new Event('input'))
}