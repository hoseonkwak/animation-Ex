/* global document, window, requestAnimationFrame, cancelAnimationFrame, performance, Image */
// Independently authored liquid/RGB slider. Kwak Motion Lab, MIT. No Pixi or third-party adapter code.
export function mountOwnLiquidSliderV155(options) {
  const host = document.querySelector('#rgbKineticSlider'),
    canvas = document.createElement('canvas')
  host.appendChild(canvas)
  host.tabIndex = 0
  host.setAttribute('role', 'group')
  host.setAttribute('aria-label', '자체 액체 효과 슬라이더. 방향키 또는 좌우 스와이프')
  const caption = document.createElement('div')
  caption.className = 'own-liquid-caption'
  caption.innerHTML = '<h1></h1><p></p>'
  host.appendChild(caption)
  const title = caption.querySelector('h1'),
    subtitle = caption.querySelector('p')
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  if (!gl) throw Error('OWN_LIQUID_WEBGL_REQUIRED')
  const shader = (type, source) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    return s
  }
  const program = gl.createProgram()
  gl.attachShader(
    program,
    shader(
      gl.VERTEX_SHADER,
      'attribute vec2 aPosition;varying vec2 vUV;void main(){vUV=aPosition*0.5+0.5;gl_Position=vec4(aPosition,0.0,1.0);}',
    ),
  )
  gl.attachShader(
    program,
    shader(
      gl.FRAGMENT_SHADER,
      'precision mediump float;varying vec2 vUV;uniform sampler2D uOne;uniform sampler2D uTwo;uniform float uProgress;uniform vec2 uPointer;uniform vec2 uSize;uniform float uMotion;vec3 rgbSample(sampler2D image,vec2 uv,float shift){return vec3(texture2D(image,uv+vec2(shift,0.0)).r,texture2D(image,uv).g,texture2D(image,uv-vec2(shift,0.0)).b);}void main(){float bell=sin(3.14159265*uProgress);vec2 d=vUV-uPointer;float radius=length(d);float ripple=sin(radius*30.0-uProgress*6.2831853)*exp(-radius*3.0)*uMotion*0.65;vec2 bend=d*(ripple+bell*160.0/max(uSize.x,uSize.y));float shift=(0.9*uMotion+80.0*bell)/uSize.x;vec3 a=rgbSample(uOne,vUV+bend,shift);vec3 b=rgbSample(uTwo,vUV-bend,shift);gl_FragColor=vec4(mix(a,b,uProgress),1.0);}',
    ),
  )
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const location = {
      position: gl.getAttribLocation(program, 'aPosition'),
      one: gl.getUniformLocation(program, 'uOne'),
      two: gl.getUniformLocation(program, 'uTwo'),
      progress: gl.getUniformLocation(program, 'uProgress'),
      pointer: gl.getUniformLocation(program, 'uPointer'),
      size: gl.getUniformLocation(program, 'uSize'),
      motion: gl.getUniformLocation(program, 'uMotion'),
    },
    buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  )
  gl.enableVertexAttribArray(location.position)
  gl.vertexAttribPointer(location.position, 2, gl.FLOAT, false, 0, 0)
  const state = {
      current: 0,
      next: 0,
      progress: 0,
      transition: false,
      start: 0,
      targetX: 0.5,
      targetY: 0.5,
      x: 0.5,
      y: 0.5,
      motion: 0,
      draws: 0,
      loaded: 0,
      alive: true,
    },
    textures = []
  let frameId,
    pointerStart = null
  function captions(index) {
    title.textContent = options.labels[index][0]
    subtitle.textContent = options.labels[index][1]
    host.setAttribute('aria-label', options.labels[index][0] + ' · 방향키 또는 좌우 스와이프')
  }
  captions(0)
  function transition(direction) {
    if (state.transition || state.loaded !== options.images.length) return
    state.next = (state.current + direction + options.images.length) % options.images.length
    state.start = performance.now()
    state.progress = 0
    state.transition = true
    captions(state.next)
    host.setAttribute('aria-busy', 'true')
    document.querySelectorAll('.main-nav').forEach((a) => a.setAttribute('aria-disabled', 'true'))
  }
  document.querySelectorAll('.main-nav').forEach((a) => {
    a.setAttribute('aria-label', a.dataset.nav === 'next' ? '다음 장' : '이전 장')
    a.addEventListener('click', (e) => {
      e.preventDefault()
      transition(a.dataset.nav === 'next' ? 1 : -1)
    })
    a.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault()
        transition(a.dataset.nav === 'next' ? 1 : -1)
      }
    })
  })
  host.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault()
      transition(e.key === 'ArrowLeft' ? -1 : 1)
    }
  })
  host.addEventListener('pointermove', (e) => {
    const b = host.getBoundingClientRect()
    state.targetX = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width))
    state.targetY = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height))
  })
  host.addEventListener('pointerdown', (e) => {
    pointerStart = { x: e.clientX, y: e.clientY }
    host.setPointerCapture(e.pointerId)
  })
  host.addEventListener('pointerup', (e) => {
    if (pointerStart && Math.abs(e.clientX - pointerStart.x) > window.innerWidth * 0.4)
      transition(e.clientX < pointerStart.x ? 1 : -1)
    pointerStart = null
  })
  host.addEventListener('pointercancel', () => {
    pointerStart = null
  })
  function resize() {
    canvas.width = host.clientWidth
    canvas.height = host.clientHeight
    gl.viewport(0, 0, canvas.width, canvas.height)
  }
  window.addEventListener('resize', resize)
  resize()
  Object.defineProperty(host, 'ownLiquidSnapshot', {
    get: () =>
      Object.freeze({
        renderer: 'independent-native-WebGL',
        originalPluginRecovered: false,
        pixiBundled: false,
        adapterBundled: false,
        loaded: state.loaded,
        current: state.current,
        next: state.next,
        progress: state.progress,
        transition: state.transition,
        draws: state.draws,
        duration: 1,
        cursorMomentum: 0.14,
        cursorScaleIntensity: 0.65,
        swipeDistance: window.innerWidth * 0.4,
        transitionScaleIntensity: 30,
        transitionScaleAmplitude: 160,
        imagesRgbIntensity: 0.9,
        navImagesRgbIntensity: 80,
        textsRgbIntensity: 0.03,
        navTextsRgbIntensity: 15,
        pointer: Object.freeze({ x: state.x, y: state.y }),
        target: Object.freeze({ x: state.targetX, y: state.targetY }),
        uniformPointer: Object.freeze(
          Array.from(gl.getUniform(program, location.pointer) || [0, 0]),
        ),
        uniformProgress: gl.getUniform(program, location.progress),
        motion: state.motion,
        width: canvas.width,
        height: canvas.height,
        linked: gl.getProgramParameter(program, gl.LINK_STATUS),
        glError: gl.getError(),
      }),
  })
  function render(now) {
    if (!state.alive) return
    frameId = requestAnimationFrame(render)
    if (state.loaded !== options.images.length) return
    const oldX = state.x,
      oldY = state.y
    state.x += (state.targetX - state.x) * 0.14
    state.y += (state.targetY - state.y) * 0.14
    state.motion = Math.min(1, Math.hypot(state.x - oldX, state.y - oldY) * 16)
    if (state.transition) {
      state.progress = Math.min(1, (now - state.start) / 1000)
      if (state.progress === 1) {
        state.current = state.next
        state.progress = 0
        state.transition = false
        host.setAttribute('aria-busy', 'false')
        document
          .querySelectorAll('.main-nav')
          .forEach((a) => a.setAttribute('aria-disabled', 'false'))
      }
    }
    gl.useProgram(program)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, textures[state.current])
    gl.uniform1i(location.one, 0)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, textures[state.next])
    gl.uniform1i(location.two, 1)
    gl.uniform1f(location.progress, state.progress)
    gl.uniform2f(location.pointer, state.x, 1 - state.y)
    gl.uniform2f(location.size, canvas.width, canvas.height)
    gl.uniform1f(location.motion, state.motion)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
    state.draws++
    const bell = Math.sin(Math.PI * state.progress),
      offset = bell * 15 + state.motion * 0.03 * 30
    caption.style.transform =
      'translate(' +
      (state.x - 0.5) * 8 +
      'px,' +
      (state.y - 0.5) * 8 +
      'px) rotateX(' +
      (state.y - 0.5) * 4 +
      'deg) rotateY(' +
      (state.x - 0.5) * 4 +
      'deg)'
    title.style.textShadow =
      offset + 'px 0 rgba(255,70,90,.7),' + -offset + 'px 0 rgba(60,220,255,.7)'
  }
  for (let i = 0; i < options.images.length; i++) {
    const image = new Image()
    image.onload = () => {
      const t = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      textures[i] = t
      state.loaded++
    }
    image.onerror = () => {
      throw Error('OWN_LIQUID_TEXTURE_LOAD')
    }
    image.src = options.images[i]
  }
  frameId = requestAnimationFrame(render)
  window.addEventListener(
    'pagehide',
    () => {
      state.alive = false
      cancelAnimationFrame(frameId)
      window.removeEventListener('resize', resize)
      textures.forEach((t) => gl.deleteTexture(t))
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
    { once: true },
  )
  const note = document.createElement('p')
  note.className = 'own-liquid-note'
  note.textContent = '자체 WebGL 액체/RGB 효과 · 예약 UI는 레이아웃 샘플'
  document.querySelector('.container').appendChild(note)
  const showNote = (e) => {
    e.preventDefault()
    note.textContent = '실제 예약 서비스가 아닌 액체 전환과 여행 검색 레이아웃 연습입니다.'
  }
  document.querySelector('.menu').addEventListener('click', showNote)
  const search = document.querySelector('.ticket .search')
  search.tabIndex = 0
  search.setAttribute('role', 'button')
  search.setAttribute('aria-label', '샘플 안내')
  search.addEventListener('click', showNote)
  search.addEventListener('keydown', (e) => {
    if (['Enter', ' '].includes(e.key)) showNote(e)
  })
}
