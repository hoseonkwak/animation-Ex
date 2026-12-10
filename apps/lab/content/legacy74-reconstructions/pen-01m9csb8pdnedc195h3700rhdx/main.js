/* global document */
const scene = document.querySelector('.random-scene')
document
  .querySelectorAll('[name=theme]')
  .forEach((input) => input.addEventListener('change', () => (scene.dataset.theme = input.value)))
