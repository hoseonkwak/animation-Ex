/* Independent new character/art/motion/audio. Kwak Motion Lab MIT. No original character SVG/code/song copied. */
;(() => {
  const $ = (id) => document.getElementById(id),
    creature = $('creature'),
    media = matchMedia('(prefers-reduced-motion: reduce)'),
    modes = ['sing', 'sad', 'angry', 'surprise'],
    labels = {
      sing: '노래하는 중',
      sad: '앗, 살살 눌러줘요',
      angry: '다섯 번! 잠깐 쉬고 싶어요',
      surprise: '어? 다시 중심으로!',
    },
    state = {
      started: false,
      mode: 'sing',
      hits: 0,
      phase: 'waiting',
      elapsed: 0,
      reaction: 0,
      time: 0,
      frames: 0,
      offsetX: 0,
      offsetY: 0,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      reduced: media.matches,
      sound: false,
      accessories: { sparkles: false, glasses: false, bow: false, hat: false },
      contextsCreated: 0,
      notesPlayed: 0,
    },
    target = { x: 0, y: 0 },
    audioState = { context: null, oscillator: null, gain: null, analyser: null, nextNote: 0 }
  let last = performance.now(),
    audioError = null
  const setMode = (mode) => {
    if (!modes.includes(mode)) throw Error('UNKNOWN_STATE')
    state.mode = mode
    $('status').textContent = labels[mode]
    $('scene').setAttribute('data-expression', mode)
    const mouth = {
      sing: 'M-18-24Q0-6 18-24Q17 3 0 5Q-17 3-18-24Z',
      sad: 'M-20-8Q0-34 20-8Q0-19-20-8Z',
      angry: 'M-22-12L20-12L12-1H-14Z',
      surprise: 'M-12-19Q0-34 12-19Q23 8 0 10Q-23 8-12-19Z',
    }[mode]
    $('mouth').setAttribute('d', mouth)
    $('brow-left').setAttribute(
      'd',
      mode === 'angry'
        ? 'M-55-98L-20-87'
        : mode === 'sad'
          ? 'M-55-87L-20-100'
          : 'M-55-94Q-35-101-20-94',
    )
    $('brow-right').setAttribute(
      'd',
      mode === 'angry' ? 'M19-87L54-98' : mode === 'sad' ? 'M19-100L54-87' : 'M19-94Q35-101 54-94',
    )
  }
  const mute = () => {
    if (audioState.gain && audioState.context) {
      audioState.gain.gain.cancelScheduledValues(audioState.context.currentTime)
      audioState.gain.gain.setValueAtTime(0, audioState.context.currentTime)
    }
  }
  async function toggleSound() {
    if (!state.started) {
      $('status').textContent = '먼저 무대에 올려주세요'
      return
    }
    if (state.sound) {
      state.sound = false
      mute()
    } else {
      try {
        if (!audioState.context) {
          const Context = window.AudioContext || window.webkitAudioContext
          audioState.context = new Context()
          state.contextsCreated++
          audioState.oscillator = audioState.context.createOscillator()
          audioState.gain = audioState.context.createGain()
          audioState.analyser = audioState.context.createAnalyser()
          audioState.analyser.fftSize = 2048
          audioState.oscillator.type = 'sine'
          audioState.gain.gain.value = 0
          audioState.oscillator.connect(audioState.gain)
          audioState.gain.connect(audioState.analyser)
          audioState.analyser.connect(audioState.context.destination)
          audioState.oscillator.start()
        }
        await audioState.context.resume()
        state.sound = true
        audioState.nextNote = 0
      } catch (e) {
        audioError = String(e)
        state.sound = false
        $('status').textContent = '이 브라우저에서는 합성음을 사용할 수 없어요'
      }
    }
    $('sound').setAttribute('aria-pressed', String(state.sound))
    $('sound').textContent = state.sound ? '합성음 끄기' : '합성음 켜기'
  }
  function start() {
    state.started = true
    state.phase = 'enter'
    state.elapsed = 0
    state.hits = 0
    setMode('sing')
    $('start').hidden = true
  }
  function hit(e) {
    if (!state.started) return
    const r = $('hit-area').getBoundingClientRect(),
      x = e.clientX ?? r.x + r.width / 2,
      y = e.clientY ?? r.y + r.height / 2
    target.x = Math.max(-45, Math.min(45, (r.x + r.width / 2 - x) * 0.45))
    target.y = Math.max(-30, Math.min(30, (r.y + r.height / 2 - y) * 0.35))
    state.hits++
    state.phase = 'recoil'
    state.elapsed = 0
    state.reaction = 1
    setMode(state.hits >= 5 ? 'angry' : 'sad')
  }
  function reset() {
    state.started = false
    state.phase = 'waiting'
    state.elapsed = 0
    state.hits = 0
    state.sound = false
    state.reaction = 0
    target.x = target.y = 0
    mute()
    $('start').hidden = false
    $('sound').textContent = '합성음 켜기'
    $('sound').setAttribute('aria-pressed', 'false')
    for (const key of Object.keys(state.accessories)) {
      state.accessories[key] = false
      $(key).toggleAttribute('hidden', true)
      document.querySelector('[data-accessory="' + key + '"]').setAttribute('aria-pressed', 'false')
    }
    setMode('sing')
    $('status').textContent = '공연 준비 중'
  }
  $('start').addEventListener('click', start)
  $('hit-area').addEventListener('click', hit)
  $('hit-area').addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      hit({})
    }
  })
  $('sound').addEventListener('click', toggleSound)
  $('reset').addEventListener('click', reset)
  for (const b of document.querySelectorAll('[data-accessory]'))
    b.addEventListener('click', () => {
      const key = b.dataset.accessory
      if (!(key in state.accessories)) throw Error('UNSUPPORTED_ACCESSORY')
      state.accessories[key] = !state.accessories[key]
      $(key).toggleAttribute('hidden', !state.accessories[key])
      b.setAttribute('aria-pressed', String(state.accessories[key]))
      state.reaction = 0.45
    })
  media.addEventListener('change', () => {
    state.reduced = media.matches
  })
  window.addEventListener('pagehide', () => {
    state.sound = false
    mute()
  })
  function render(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    state.time += dt
    state.elapsed += dt
    state.frames++
    if (state.started) {
      if (state.phase === 'enter' && state.elapsed > 1.2) {
        state.phase = 'idle'
        state.elapsed = 0
      }
      if (state.phase === 'recoil' && state.elapsed > 1.15) {
        state.phase = 'return'
        state.elapsed = 0
        setMode('surprise')
      } else if (state.phase === 'return' && state.elapsed > 1.6) {
        state.phase = 'idle'
        state.elapsed = 0
        state.hits = 0
        setMode('sing')
      }
    }
    state.reaction *= Math.exp(-dt * 3.2)
    const moving = state.started && !state.reduced,
      float = moving && state.mode === 'sing'
    state.offsetX = moving ? Math.sin(state.time * 1.1) * 5 + target.x * state.reaction : 0
    state.offsetY = moving ? Math.sin(state.time * 1.8) * 8 + target.y * state.reaction : 0
    state.rotation = moving ? Math.sin(state.time * 1.1) * 2 + target.x * state.reaction * 0.25 : 0
    const entry =
      state.phase === 'enter' && !state.reduced
        ? -Math.pow(Math.max(0, 1 - state.elapsed / 1.2), 3) * 80
        : 0
    state.scaleX = 1 + (moving ? Math.sin(state.elapsed * 19) * state.reaction * 0.15 : 0)
    state.scaleY = 1 - (moving ? Math.sin(state.elapsed * 19) * state.reaction * 0.12 : 0)
    creature.setAttribute(
      'transform',
      `translate(${360 + state.offsetX} ${310 + state.offsetY + entry}) rotate(${state.rotation}) scale(${state.scaleX} ${state.scaleY})`,
    )
    for (const [i, el] of [...$('notes').children].entries()) {
      el.setAttribute(
        'transform',
        float
          ? `translate(${Math.sin(state.time + i) * 8} ${-Math.sin(state.time * 1.3 + i) * 20})`
          : 'translate(0 0)',
      )
    }
    for (const [i, el] of [...$('ripples').children].entries()) {
      el.setAttribute(
        'opacity',
        float ? String(0.15 + 0.35 * (1 + Math.sin(state.time * 2 - i)) * 0.5) : '.15',
      )
    }
    const open = state.mode === 'sing' && moving ? 1 + Math.sin(state.time * 5) * 0.18 : 1
    $('mouth').setAttribute('transform', `translate(0 -10) scale(1 ${open}) translate(0 10)`)
    for (const el of document.querySelectorAll('.eye-glint'))
      el.setAttribute('r', state.accessories.sparkles ? '8' : '5')
    if (audioState.context && state.sound) {
      const at = audioState.context.currentTime
      if (at >= audioState.nextNote) {
        const melody = [
            261.6256, 329.6276, 391.9954, 349.2282, 329.6276, 293.6648, 391.9954, 523.2511,
          ],
          frequency =
            state.mode === 'sing'
              ? melody[state.notesPlayed % melody.length]
              : state.mode === 'angry'
                ? 164.8138
                : state.mode === 'sad'
                  ? 220
                  : 440
        audioState.oscillator.frequency.setTargetAtTime(frequency, at, 0.015)
        audioState.gain.gain.cancelScheduledValues(at)
        audioState.gain.gain.setValueAtTime(0, at)
        audioState.gain.gain.linearRampToValueAtTime(0.075, at + 0.04)
        audioState.gain.gain.setValueAtTime(0.075, at + 0.17)
        audioState.gain.gain.linearRampToValueAtTime(0, at + 0.34)
        audioState.nextNote = at + 0.42
        state.notesPlayed++
      }
    }
    requestAnimationFrame(render)
  }
  setMode('sing')
  $('status').textContent = '공연 준비 중'
  requestAnimationFrame(render)
  globalThis.__readLumi = () => ({
    state: { ...state, accessories: { ...state.accessories } },
    audio: {
      contextCount: state.contextsCreated,
      contextState: audioState.context?.state || 'none',
      oscillatorCount: audioState.oscillator ? 1 : 0,
      frequency: audioState.oscillator?.frequency.value || 0,
      gain: audioState.gain?.gain.value || 0,
      nextNote: audioState.nextNote,
      error: audioError,
    },
    analyser: audioState.analyser,
    context: audioState.context,
  })
})()
