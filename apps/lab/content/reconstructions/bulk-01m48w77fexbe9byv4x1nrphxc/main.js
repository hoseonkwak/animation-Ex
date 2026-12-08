document.querySelector('#select-text').onclick = () => {
  const text = document.querySelector('.selection-text')
  const range = document.createRange()
  range.selectNodeContents(text)
  getSelection().removeAllRanges()
  getSelection().addRange(range)
  text.classList.toggle('selected')
}
