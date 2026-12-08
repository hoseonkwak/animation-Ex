const panel = document.querySelector('.wheel-scroll')
panel.onscroll = () =>
  panel.style.setProperty('--scroll', panel.scrollTop / (panel.scrollHeight - panel.clientHeight))
document.querySelector('#wheel-next').onclick = () => (panel.scrollTop += 120)
