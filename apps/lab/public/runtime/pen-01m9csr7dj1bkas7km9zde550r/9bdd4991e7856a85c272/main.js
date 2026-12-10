/* global document */
const samples = {
    17: { name: '지우', team: '블루 차고', color: '#3f7cb9' },
    28: { name: '세린', team: '선셋 팀', color: '#c77251' },
    42: { name: '도윤', team: '포레스트 랩', color: '#4e8b6e' },
  },
  select = document.querySelector('select'),
  scene = document.querySelector('.driver-scene')
select.addEventListener('change', () => {
  const sample = samples[select.value]
  scene.style.setProperty('--team', sample.color)
  scene.dataset.driver = select.value
  document.querySelector('.driver-name').textContent = sample.name
  document.querySelector('.team-name').textContent = sample.team
  document.querySelector('.race-number').textContent = select.value
})
