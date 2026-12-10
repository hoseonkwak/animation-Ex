/* global document */
document.querySelector('.next').addEventListener('click', () => {
  const panel = document.querySelector('.transition-panel'),
    on = panel.dataset.step === '0'
  panel.dataset.step = on ? '1' : '0'
  document.querySelector('.panel-caption').textContent = on ? '저녁의 정원' : '아침의 정원'
})
