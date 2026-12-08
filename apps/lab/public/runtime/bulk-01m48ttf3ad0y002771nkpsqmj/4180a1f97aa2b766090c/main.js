document
  .querySelector('#collapse-all')
  .addEventListener('click', () =>
    document.querySelectorAll('details').forEach((detail) => (detail.open = false)),
  )
