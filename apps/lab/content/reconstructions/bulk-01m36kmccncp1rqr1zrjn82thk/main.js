const text = document.querySelector('.pointer-text')
text.onpointermove = (e) => {
  const r = text.getBoundingClientRect(),
    x = (e.clientX - r.left) / r.width - 0.5,
    y = (e.clientY - r.top) / r.height - 0.5
  text.style.setProperty('--ry', x * 35 + 'deg')
  text.style.setProperty('--rx', -y * 30 + 'deg')
  text.style.setProperty('--sx', x * 20 + 'px')
  text.style.setProperty('--sy', y * 20 + 'px')
}
text.onpointerleave = () => {
  text.style.setProperty('--ry', '0deg')
  text.style.setProperty('--rx', '0deg')
}
document.querySelector('#direction').onclick = () => {
  text.style.setProperty('--ry', '18deg')
  text.style.setProperty('--rx', '-12deg')
  text.style.setProperty('--sx', '10px')
  text.style.setProperty('--sy', '6px')
}
