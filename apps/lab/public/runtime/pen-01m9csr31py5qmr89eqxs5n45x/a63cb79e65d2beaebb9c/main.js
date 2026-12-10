/* global document, window, AudioContext, setInterval, clearInterval */
let audio,
  timer,
  step = 0
const scene = document.querySelector('.scene'),
  buttons = [...document.querySelectorAll('[data-step]')],
  play = document.querySelector('.play')
buttons.forEach((b) =>
  b.addEventListener('click', () =>
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')),
  ),
)
function tick() {
  buttons.forEach((b, i) => (b.dataset.current = String(i === step)))
  if (buttons[step].getAttribute('aria-pressed') === 'true') {
    const o = audio.createOscillator(),
      g = audio.createGain()
    o.type = 'sine'
    o.frequency.value = [262, 294, 330, 349, 392, 440, 494, 523][step]
    g.gain.setValueAtTime(0.12, audio.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.18)
    o.connect(g)
    g.connect(audio.destination)
    o.start()
    o.stop(audio.currentTime + 0.2)
  }
  scene.dataset.tick = String(Number(scene.dataset.tick || 0) + 1)
  step = (step + 1) % 8
}
play.addEventListener('click', async () => {
  if (timer) {
    clearInterval(timer)
    timer = null
    play.textContent = '패턴 재생'
    play.setAttribute('aria-pressed', 'false')
    scene.dataset.playing = 'false'
    document.querySelector('.audio-state').textContent = '재생을 멈췄습니다.'
    buttons.forEach((b) => (b.dataset.current = 'false'))
    return
  }
  try {
    audio ??= new AudioContext()
    await audio.resume()
    tick()
    timer = setInterval(tick, 260)
    scene.dataset.playing = 'true'
    scene.dataset.audioState = audio.state
    play.textContent = '재생 멈추기'
    play.setAttribute('aria-pressed', 'true')
    document.querySelector('.audio-state').textContent =
      '직접 만든 패턴을 합성음으로 재생 중입니다.'
  } catch {
    document.querySelector('.audio-state').textContent =
      '이 브라우저에서는 Web Audio를 사용할 수 없습니다.'
    scene.dataset.audioState = 'unavailable'
  }
})
window.addEventListener('pagehide', () => {
  if (timer) clearInterval(timer)
  audio?.close()
})
