/* global document */
document.querySelectorAll('[data-cursor]').forEach((el) => {
  for (const event of ['pointerenter', 'focus'])
    el.addEventListener(event, () => {
      document.querySelector('.current').textContent = '현재 커서: ' + el.dataset.cursor
    })
})
