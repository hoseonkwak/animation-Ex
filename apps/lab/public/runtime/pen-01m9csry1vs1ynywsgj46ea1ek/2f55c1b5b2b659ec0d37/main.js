/* global document */
document
  .querySelector('#corner')
  .addEventListener('input', (e) =>
    document.querySelector('.corner-sample').style.setProperty('--corner', e.target.value + 'px'),
  )
