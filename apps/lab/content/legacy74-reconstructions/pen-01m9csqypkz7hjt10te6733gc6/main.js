/* global document */
document
  .querySelectorAll('input[type=color]')
  .forEach((input) =>
    input.addEventListener('input', () =>
      document.querySelector('.scene').style.setProperty('--' + input.id, input.value),
    ),
  )
