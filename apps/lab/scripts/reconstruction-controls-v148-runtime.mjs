/* global document, window, gsap */
// Independently authored native WebGL noise-button renderer. Kwak Motion Lab, MIT.
// No Pixi or third-party uniform adapter code is imported or executed.
export function mountOwnNoiseButtonsV148() {
  const vertexSource = `attribute vec2 a_position;void main(){gl_Position=vec4(a_position,0.0,1.0);}`
  const fragmentSource = `
precision highp float;
uniform vec2 u_size;
uniform vec2 u_scale;
uniform float u_shift;
uniform float u_border;
uniform float u_wave;
uniform float u_fill;
float polygonDistance(vec2 p,vec2 size,float corner){
  float distance=min(min(p.x,p.y),min(size.x-p.x,size.y-p.y));
  distance=min(distance,(p.x+p.y-corner)*0.70710678);
  return min(distance,(size.x-p.x+size.y-p.y-corner)*0.70710678);
}
float ownNoise(vec2 p){vec2 cell=floor(p*vec2(0.12,0.18));return fract(sin(cell.x*13.4+cell.y*27.9)*9341.23);}
void main(){
  vec2 point=vec2(gl_FragCoord.x,u_size.y-gl_FragCoord.y)-vec2(20.0+u_border*0.5);
  vec2 size=u_size-vec2(40.0+u_border);
  float corner=30.0-u_border*0.5;
  float mask=smoothstep(-0.6,0.6,polygonDistance(point,size,corner)+u_border*0.5);
  float noiseValue=ownNoise(point+vec2(u_shift,0.0))*2.0-1.0;
  vec2 displaced=point+noiseValue*u_scale;
  float distance=polygonDistance(displaced,size,corner);
  float inside=smoothstep(-0.7,0.7,distance);
  float border=u_border>0.0?1.0-smoothstep(u_border*0.5-0.7,u_border*0.5+0.7,abs(distance)):0.0;
  float wave=(0.5+0.5*sin(displaced.x*0.13+sin(displaced.y*0.08)*3.0))*u_wave;
  float alpha=max(border,max(u_fill,wave)*inside)*mask;
  gl_FragColor=vec4(vec3(1.0),alpha);
}`
  document.querySelectorAll('.noise_btn').forEach((button, index) => {
    const canvas = document.createElement('canvas')
    canvas.className = 'noise-canvas'
    canvas.setAttribute('aria-hidden', 'true')
    button.classList.add('noise-container')
    button.appendChild(canvas)
    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    })
    if (!gl) throw new Error('OWN_NOISE_WEBGL_UNAVAILABLE')
    const compile = (type, source) => {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error('OWN_NOISE_SHADER_ERROR: ' + gl.getShaderInfoLog(shader))
      return shader
    }
    const vertex = compile(gl.VERTEX_SHADER, vertexSource),
      fragment = compile(gl.FRAGMENT_SHADER, fragmentSource),
      program = gl.createProgram()
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error('OWN_NOISE_LINK_ERROR: ' + gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1]),
      gl.STATIC_DRAW,
    )
    const attribute = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(attribute)
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0)
    const uniforms = Object.fromEntries(
      ['size', 'scale', 'shift', 'border', 'wave', 'fill'].map((name) => [
        name,
        gl.getUniformLocation(program, 'u_' + name),
      ]),
    )
    const profile =
      index === 0 ? { border: 5, wave: 0.2, fill: 0 } : { border: 0, wave: 0, fill: 1 }
    const state = { x: 0, y: 0, shift: 0 }
    let width = 0,
      height = 0,
      running = false,
      timeline,
      resizeTimer,
      draws = 0
    const render = () => {
      gl.useProgram(program)
      gl.uniform2f(uniforms.size, width, height)
      gl.uniform2f(uniforms.scale, state.x, state.y)
      gl.uniform1f(uniforms.shift, state.shift)
      gl.uniform1f(uniforms.border, profile.border)
      gl.uniform1f(uniforms.wave, profile.wave)
      gl.uniform1f(uniforms.fill, profile.fill)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      draws++
    }
    const resize = () => {
      const nextWidth = button.offsetWidth + 40,
        nextHeight = button.offsetHeight + 40
      if (width === nextWidth && height === nextHeight) return
      timeline?.kill()
      running = false
      width = canvas.width = nextWidth
      height = canvas.height = nextHeight
      gl.viewport(0, 0, width, height)
      state.x = state.y = 0
      state.shift = -width * 3 * 0.66
      timeline = gsap
        .timeline({
          paused: true,
          onStart: () => (running = true),
          onUpdate: render,
          onComplete: () => (running = false),
        })
        .to(state, { x: 30, y: 50, duration: 0.2, ease: 'power1.out' }, 0)
        .fromTo(
          state,
          { shift: -width * 3 * 0.66 },
          { shift: 0, duration: 0.5, ease: 'power1.out', immediateRender: false },
          0,
        )
        .to(state, { x: 0, y: 0, duration: 0.2, ease: 'power1.out' }, 0.3)
      render()
    }
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(resize, 100)
    }
    const play = () => {
      if (running) return
      running = true
      state.x = state.y = 0
      state.shift = -width * 3 * 0.66
      timeline.restart()
    }
    resize()
    button.setAttribute('role', 'button')
    button.setAttribute('aria-label', '자체 노이즈 버튼 효과 실행')
    button.addEventListener('pointerenter', play)
    button.addEventListener('focus', play)
    button.addEventListener('click', (event) => {
      event.preventDefault()
      play()
    })
    button.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        play()
      }
    })
    window.addEventListener('resize', onResize)
    Object.defineProperty(button, 'ownNoiseSnapshot', {
      get() {
        const gpuScale = gl.getUniform(program, uniforms.scale)
        return Object.freeze({
          renderer: 'native-WebGL',
          originalRendererRecovered: false,
          width,
          height,
          scale: Object.freeze({ x: state.x, y: state.y }),
          uniformScale: Object.freeze({ x: gpuScale[0], y: gpuScale[1] }),
          shift: state.shift,
          uniformShift: gl.getUniform(program, uniforms.shift),
          running,
          duration: timeline.duration(),
          progress: timeline.progress(),
          draws,
          vertices: 6,
          linked: gl.getProgramParameter(program, gl.LINK_STATUS),
          glError: gl.getError(),
          profile: Object.freeze({ ...profile }),
          preserveDrawingBuffer: gl.getContextAttributes().preserveDrawingBuffer,
        })
      },
    })
    button.classList.add('canvas-ready')
    window.addEventListener(
      'pagehide',
      () => {
        window.clearTimeout(resizeTimer)
        window.removeEventListener('resize', onResize)
        timeline.kill()
        gl.deleteBuffer(buffer)
        gl.deleteProgram(program)
        gl.deleteShader(vertex)
        gl.deleteShader(fragment)
      },
      { once: true },
    )
  })
}
