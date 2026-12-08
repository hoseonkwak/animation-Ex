const panel = document.querySelector('.zoom-scroll')
panel.onscroll = () => {
  panel.style.setProperty('--progress', panel.scrollTop / (panel.scrollHeight - panel.clientHeight))
}
document.querySelector('#zoom-more').onclick = () => {
  panel.scrollTop = panel.scrollTop > 300 ? 0 : panel.scrollTop + 180
}
