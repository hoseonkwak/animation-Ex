const panel = document.querySelector('main')
const control = panel.querySelector('button')
const box = panel.querySelector('.frame')
control.onclick = () => {
 const fit = panel.classList.toggle('active')
 box.style.width = fit ? box.firstElementChild.offsetWidth + 4 + 'px' : '148px'
 control.textContent = fit ? '고정 너비로' : '내용에 맞추기'
}