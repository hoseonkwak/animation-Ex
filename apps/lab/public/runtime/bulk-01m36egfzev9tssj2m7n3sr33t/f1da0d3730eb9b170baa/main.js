let slide = 0
function render() {
  document.querySelector('.slides').style.transform = 'translateX(' + -slide * 100 + '%)'
  document.body.dataset.slide = slide
}
document.querySelector('#next').onclick = () => {
  slide = (slide + 1) % 3
  render()
}
document.querySelector('#previous').onclick = () => {
  slide = (slide + 2) % 3
  render()
}
