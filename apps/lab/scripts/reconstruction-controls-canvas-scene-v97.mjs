/* global document, ResizeObserver, requestAnimationFrame, cancelAnimationFrame, devicePixelRatio */
export function mountCodeSampleSceneV97(canvas, options = {}) {
  if (!(canvas instanceof document.defaultView.HTMLCanvasElement))
    throw new Error('CODE_SAMPLE_CANVAS_REQUIRED')
  const ctx = canvas.getContext('2d')
  let playing = false,
    destroyed = false,
    elapsed = 0,
    lastStamp = 0,
    animation = 0,
    frames = 0
  const controls = options.controls === false ? null : document.createElement('div')
  const toggle = controls ? document.createElement('button') : null
  const caption = controls ? document.createElement('span') : null
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', options.label || '코드로 그린 샘플 장면')
  canvas.classList.add('code-sample-canvas-v97')
  if (!document.getElementById('code-sample-v97-style')) {
    const style = document.createElement('style')
    style.id = 'code-sample-v97-style'
    style.textContent =
      '.code-sample-canvas-v97{display:block;width:100%;aspect-ratio:16/9;height:auto}.code-sample-controls-v97{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:#102036;color:#eaf1f7;font:12px/1.4 system-ui,sans-serif;box-sizing:border-box}.code-sample-controls-v97 button{border:1px solid #7493ac;border-radius:6px;padding:5px 10px;background:#ecf4fa;color:#11243a;font:13px system-ui,sans-serif;cursor:pointer}.code-sample-controls-v97 button:focus-visible{outline:3px solid #69bff4;outline-offset:2px}'
    document.head.appendChild(style)
  }
  if (controls) {
    controls.className = 'code-sample-controls-v97'
    toggle.type = 'button'
    caption.textContent = '코드로 그린 샘플 · 음원 없음'
    controls.append(toggle, caption)
    canvas.insertAdjacentElement('afterend', controls)
    controls.addEventListener('click', (e) => e.stopPropagation())
    toggle.addEventListener('click', () => (playing ? pause() : play()))
  }
  function updateControl() {
    if (!toggle) return
    toggle.textContent = playing ? '일시정지' : '재생'
    toggle.setAttribute('aria-label', playing ? '코드 샘플 일시정지' : '코드 샘플 재생')
    toggle.setAttribute('aria-pressed', String(playing))
  }
  function size() {
    const rect = canvas.getBoundingClientRect(),
      ratio = Math.min(2, Math.max(1, devicePixelRatio || 1))
    const width = Math.max(1, Math.round((rect.width || 480) * ratio)),
      height = Math.max(1, Math.round((rect.height || ((rect.width || 480) * 9) / 16) * ratio))
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    return { width, height }
  }
  function draw() {
    const { width: w, height: h } = size(),
      t = elapsed
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    const bg = ctx.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#10253d')
    bg.addColorStop(1, '#254c65')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 26; i++) {
      const x = (((i * 71) % 503) / 503) * w,
        y = (((i * 47) % 211) / 211) * h * 0.65
      ctx.fillStyle = 'rgba(225,245,255,.65)'
      ctx.beginPath()
      ctx.arc(x, y, Math.max(1, w / 550), 0, Math.PI * 2)
      ctx.fill()
    }
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x <= w + 8; x += 8) {
        const y =
          h * (0.6 + layer * 0.12) +
          Math.sin((x / w) * 7 + t * (0.3 + layer * 0.15) + layer * 1.4) * h * 0.07
        ctx.lineTo(x, y)
      }
      ctx.lineTo(w, h)
      ctx.closePath()
      ctx.fillStyle = ['#397c8c', '#2d6375', '#1b435b'][layer]
      ctx.fill()
    }
    const orbitX = w * (0.5 + Math.cos(t * 0.8) * 0.22),
      orbitY = h * (0.42 + Math.sin(t * 0.65) * 0.16)
    const sun = ctx.createRadialGradient(orbitX, orbitY, 0, orbitX, orbitY, w * 0.085)
    sun.addColorStop(0, '#fff6ba')
    sun.addColorStop(0.65, '#e9b870')
    sun.addColorStop(1, 'rgba(255,222,150,0)')
    ctx.fillStyle = sun
    ctx.beginPath()
    ctx.arc(orbitX, orbitY, w * 0.085, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(170,232,246,.55)'
    ctx.lineWidth = Math.max(1, w / 450)
    ctx.beginPath()
    ctx.ellipse(w * 0.5, h * 0.42, w * 0.22, h * 0.16, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#e6f1f8'
    ctx.font = Math.max(10, w / 40) + 'px system-ui'
    ctx.fillText('CODE SAMPLE', w * 0.035, h * 0.09)
    ctx.font = Math.max(10, w / 55) + 'px system-ui'
    ctx.fillText(playing ? '재생 중' : '일시정지', w * 0.035, h * 0.94)
  }
  function tick(stamp) {
    if (!playing || destroyed) return
    if (!canvas.isConnected) {
      destroy()
      return
    }
    if (lastStamp) elapsed += Math.max(0, Math.min(0.1, (stamp - lastStamp) / 1000))
    lastStamp = stamp
    draw()
    frames++
    animation = requestAnimationFrame(tick)
  }
  function play() {
    if (destroyed) return Promise.resolve()
    if (!playing) {
      playing = true
      lastStamp = 0
      updateControl()
      draw()
      animation = requestAnimationFrame(tick)
    }
    return Promise.resolve()
  }
  function pause() {
    if (destroyed) return
    playing = false
    cancelAnimationFrame(animation)
    animation = 0
    lastStamp = 0
    updateControl()
    draw()
  }
  function stop() {
    if (!destroyed) {
      pause()
      elapsed = 0
      draw()
    }
  }
  function destroy() {
    if (destroyed) return
    playing = false
    destroyed = true
    cancelAnimationFrame(animation)
    observer.disconnect()
    controls?.remove()
  }
  const api = Object.freeze({
    play,
    pause,
    stop,
    destroy,
    get paused() {
      return !playing
    },
    get time() {
      return elapsed
    },
    get frames() {
      return frames
    },
    get destroyed() {
      return destroyed
    },
  })
  Object.defineProperties(canvas, {
    codeSampleScene: { value: api },
    paused: { get: () => !playing },
    currentTime: { get: () => elapsed },
    play: { value: play },
    pause: { value: pause },
  })
  const observer = new ResizeObserver(() => {
    if (!destroyed) draw()
  })
  observer.observe(canvas)
  updateControl()
  draw()
  if (options.autoPlay) play()
  return api
}
