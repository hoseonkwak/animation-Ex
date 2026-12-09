/* Independent SVG story + synthesized tones, Kwak Motion Lab, MIT. No original animation or audio copied. */
;(() => {
  const svg = document.querySelector('svg'),
    cards = [...document.querySelectorAll('.story-card')],
    play = document.getElementById('play'),
    speed = document.getElementById('speed'),
    volume = document.getElementById('volume'),
    names = ['기차', '배', '로켓', '등불']
  const state = {
    playing: false,
    time: 0,
    speed: 1,
    volume: 0.5,
    completed: 0,
    order: [0, 1, 2, 3],
    lastBeat: -1,
  }
  let last = performance.now(),
    audio = null,
    lastScene = -1
  function shuffle() {
    state.order = [0, 1, 2, 3]
    for (let i = 3; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[state.order[i], state.order[j]] = [state.order[j], state.order[i]]
    }
  }
  function ensureAudio() {
    if (audio) return
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) return
    const context = new Context(),
      oscillator = context.createOscillator(),
      gain = context.createGain(),
      analyser = context.createAnalyser()
    gain.gain.value = 0
    analyser.fftSize = 256
    oscillator.connect(gain)
    gain.connect(analyser)
    analyser.connect(context.destination)
    oscillator.start()
    audio = { context, oscillator, gain, analyser, notes: 0 }
    context.resume().catch(() => {})
  }
  function toggle() {
    if (!state.playing) {
      if (state.time === 0) shuffle()
      ensureAudio()
      audio?.context.resume().catch(() => {})
      state.playing = true
      state.lastBeat = -1
    } else {
      state.playing = false
      audio?.gain.gain.setTargetAtTime(0, audio.context.currentTime, 0.01)
    }
    draw()
  }
  function draw() {
    const narrow = innerWidth < 640,
      width = narrow ? 600 : 960,
      center = width / 2,
      chapter = Math.min(3, Math.floor(state.time / 4)),
      active = state.order[chapter],
      phase = (state.time % 4) / 4
    svg.setAttribute('viewBox', `0 0 ${width} 620`)
    document.getElementById('shadow').setAttribute('cx', center)
    const order = state.order.map((id, slot) => ({ id, relative: (slot - chapter + 4) % 4 }))
    for (const { id, relative } of order) {
      const card = cards[id]
      let x = center,
        y = 310,
        scale = 1,
        rotate = Math.sin(phase * Math.PI * 2) * 3
      if (relative === 1) {
        x = width * 0.84
        y = 345
        scale = 0.31
        rotate = 10
      } else if (relative === 3) {
        x = width * 0.16
        y = 345
        scale = 0.31
        rotate = -10
      } else if (relative === 2) {
        y = 160
        scale = 0.35
        rotate = 0
      }
      const mix = state.playing && state.time < 0.65 ? Math.sin((state.time / 0.65) * Math.PI) : 0
      x += (id - 1.5) * 12 * mix
      y += (id % 2 ? 16 : -16) * mix
      rotate += (id % 2 ? 18 : -18) * mix
      card.setAttribute('transform', `translate(${x} ${y}) rotate(${rotate}) scale(${scale})`)
      card.dataset.active = String(id === active)
    }
    if (active !== lastScene) {
      document.getElementById('cards').append(cards[active])
      lastScene = active
    }
    document
      .querySelectorAll('.wheel')
      .forEach((w, i) =>
        w.setAttribute('transform', `translate(${i ? 85 : -90} 78) rotate(${state.time * 180})`),
      )
    document
      .getElementById('train-body')
      .setAttribute('transform', `translate(${Math.sin(state.time * 2) * 6} 0)`)
    document
      .getElementById('boat-body')
      .setAttribute('transform', `rotate(${Math.sin(state.time * 2) * 4})`)
    document
      .getElementById('rocket-body')
      .setAttribute('transform', `translate(0 ${Math.sin(state.time * 4) * 5})`)
    document
      .getElementById('rocket-flame')
      .setAttribute('opacity', 0.55 + 0.4 * Math.sin(state.time * 17))
    document
      .getElementById('lantern-glow')
      .setAttribute('opacity', 0.7 + 0.25 * Math.sin(state.time * 2))
    document.querySelector('.stage').dataset.time = state.time.toFixed(4)
    document.querySelector('.stage').dataset.playing = String(state.playing)
    document.querySelector('.stage').dataset.scene = String(active)
    play.textContent = state.playing
      ? '일시정지'
      : state.time > 0
        ? '계속 재생'
        : state.completed
          ? '다시 재생'
          : '시작하기'
    document.getElementById('status').textContent = state.playing
      ? '재생 중'
      : state.time > 0
        ? '일시정지'
        : state.completed
          ? '완료 · 처음으로'
          : '준비'
    document.getElementById('progress').textContent = `${state.time.toFixed(1)} / 16초`
    document.querySelector('.scene-caption').textContent =
      state.playing || state.time > 0
        ? `${chapter + 1}/4 · ${names[active]} 장면 · 그림을 누르면 재생/일시정지`
        : '시작하면 네 장의 순서가 섞입니다.'
    document.getElementById('speed-value').textContent = state.speed.toFixed(1) + '×'
    document.getElementById('volume-value').textContent = Math.round(state.volume * 100) + '%'
  }
  function sound() {
    if (!audio) return
    if (!state.playing) {
      audio.gain.gain.setTargetAtTime(0, audio.context.currentTime, 0.01)
      return
    }
    const beat = Math.floor(state.time * 3),
      scene = state.order[Math.min(3, Math.floor(state.time / 4))],
      notes = [
        [261.63, 329.63, 392, 523.25],
        [220, 293.66, 349.23, 440],
        [329.63, 440, 554.37, 659.25],
        [196, 246.94, 293.66, 392],
      ]
    if (beat !== state.lastBeat) {
      state.lastBeat = beat
      audio.notes++
      audio.oscillator.type = ['triangle', 'sine', 'sawtooth', 'sine'][scene]
      audio.oscillator.frequency.setTargetAtTime(
        notes[scene][beat % 4],
        audio.context.currentTime,
        0.01,
      )
    }
    const envelope = Math.exp(-5 * ((state.time * 3) % 1))
    audio.gain.gain.setTargetAtTime(envelope * state.volume * 0.12, audio.context.currentTime, 0.01)
  }
  play.addEventListener('click', toggle)
  document.querySelector('.stage').addEventListener('click', toggle)
  speed.addEventListener('input', () => {
    state.speed = +speed.value
    draw()
  })
  volume.addEventListener('input', () => {
    state.volume = +volume.value
    draw()
  })
  addEventListener('resize', draw)
  function tick(now) {
    const dt = Math.min(0.25, (now - last) / 1000)
    last = now
    const wasPlaying = state.playing
    if (state.playing) {
      state.time += dt * state.speed
      if (state.time >= 16) {
        state.playing = false
        state.time = 0
        state.completed++
      }
    }
    sound()
    if (wasPlaying) draw()
    requestAnimationFrame(tick)
  }
  draw()
  requestAnimationFrame(tick)
  globalThis.__shuffleStoryRead = () => {
    let rms = 0
    if (audio) {
      const data = new Float32Array(audio.analyser.fftSize)
      audio.analyser.getFloatTimeDomainData(data)
      rms = Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length)
    }
    return {
      ...state,
      order: [...state.order],
      audio: {
        created: !!audio,
        state: audio?.context.state || 'none',
        nodes: audio ? 3 : 0,
        oscillators: audio ? 1 : 0,
        notes: audio?.notes || 0,
        gain: audio?.gain.gain.value || 0,
        rms,
      },
    }
  }
})()
