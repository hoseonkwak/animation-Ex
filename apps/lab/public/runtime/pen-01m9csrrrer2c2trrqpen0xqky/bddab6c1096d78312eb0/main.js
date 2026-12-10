/* global document */
const range = document.querySelector('#font-size')
range.addEventListener('input', () => {
  document.querySelector('.type-sample').style.setProperty('--size', range.value + 'px')
  document.querySelector('output').value = range.value + 'px'
})
