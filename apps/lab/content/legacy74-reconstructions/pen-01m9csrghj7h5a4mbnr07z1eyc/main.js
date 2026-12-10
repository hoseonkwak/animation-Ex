/* global document, window, requestAnimationFrame */
const blob = document.querySelector('.blob'),
  scene = document.querySelector('.scene'),
  range = document.querySelector('input'),
  output = document.querySelector('output'),
  status = document.querySelector('.motion-status')
const distance = Math.max(60, document.querySelector('.motion-stage').clientWidth - 118),
  duration = 2400
const animation = blob.animate(
  [
    { transform: 'translateX(0) rotate(0deg)', borderRadius: '50%', background: '#6b61b8' },
    {
      transform: 'translateX(' + distance + 'px) rotate(180deg)',
      borderRadius: '15%',
      background: '#ce8e61',
    },
  ],
  { duration, iterations: Infinity, direction: 'alternate', fill: 'both' },
)
animation.pause()
animation.currentTime = 0
function state(label) {
  scene.dataset.playState = animation.playState
  status.textContent = label
}
document.querySelector('[data-action=start]').addEventListener('click', () => {
  animation.currentTime = 0
  animation.play()
  state('처음부터 재생하고 있습니다.')
})
document.querySelector('[data-action=pause]').addEventListener('click', () => {
  animation.pause()
  state('현재 위치에서 멈췄습니다.')
})
document.querySelector('[data-action=resume]').addEventListener('click', () => {
  animation.play()
  state('이어서 재생하고 있습니다.')
})
range.addEventListener('input', () => {
  animation.pause()
  animation.currentTime = Number(range.value) * duration
  state('선택한 진행 위치를 표시합니다.')
})
function sync() {
  const progress = animation.effect.getComputedTiming().progress ?? 0
  if (animation.playState === 'running') range.value = String(progress)
  output.value = progress.toFixed(2)
  requestAnimationFrame(sync)
}
sync()
Object.defineProperty(window, '__legacy74Timeline', {
  value: () =>
    Object.freeze({
      state: animation.playState,
      currentTime: animation.currentTime,
      progress: animation.effect.getComputedTiming().progress,
    }),
  writable: false,
  configurable: false,
})
state('재생을 시작해보세요.')
