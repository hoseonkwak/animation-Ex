const panel = document.querySelector('main')
const control = panel.querySelector('button')
const rail = panel.querySelector('.rail')
control.onclick = () => {
 const end = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1
 const step = rail.firstElementChild.offsetWidth + 12
 rail.scrollTo({left:end ? 0 : rail.scrollLeft + step, behavior:'smooth'})
}