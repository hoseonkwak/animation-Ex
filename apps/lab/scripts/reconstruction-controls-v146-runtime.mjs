/* global document, performance, requestAnimationFrame, cancelAnimationFrame, window */
// Independently authored ribbon renderer and shaders. Copyright 2026 Kwak Motion Lab, MIT.
// Does not copy or execute the referenced RetroArch shader or ShaderProgram wrapper.
export function mountOwnRibbonV146() {
  const container = document.querySelector('#container')
  if (!container) throw new Error('OWN_RIBBON_CONTAINER_MISSING')
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-label', '자체 WebGL 수식으로 움직이는 입체 리본')
  container.appendChild(canvas)
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false })
  if (!gl) throw new Error('OWN_RIBBON_WEBGL_UNAVAILABLE')
  const vertexSource = `
precision highp float;
attribute vec2 a_xz;
uniform float u_time;
varying vec3 v_normal;
varying float v_depth;
void main(){
  float x=a_xz.x;
  float z=a_xz.y;
  float phase=x*3.2+u_time*1.2;
  float detail=(x+z)*7.0+u_time*0.5;
  float height=0.12*sin(phase)+0.045*sin(z*6.4-u_time*0.8)+0.03*cos(detail);
  float dx=0.384*cos(phase)-0.21*sin(detail);
  float dz=0.288*cos(z*6.4-u_time*0.8)-0.21*sin(detail);
  v_normal=normalize(vec3(-dx,1.0,-dz));
  v_depth=z;
  gl_Position=vec4(x*1.06,height+z*0.35,z*0.03,1.0);
}`
  const fragmentSource = `
precision mediump float;
varying vec3 v_normal;
varying float v_depth;
void main(){
  vec3 normal=normalize(v_normal);
  float light=0.25+0.75*max(dot(normal,normalize(vec3(-0.5,0.8,1.2))),0.0);
  float edge=pow(abs(v_depth)*2.0,1.6);
  float opacity=(0.12+0.5*light)*(0.25+0.75*edge);
  vec3 tone=mix(vec3(0.45,0.65,0.78),vec3(1.0),light);
  gl_FragColor=vec4(tone,opacity);
}`
  const compile = (type, source) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error('OWN_RIBBON_SHADER_ERROR: ' + gl.getShaderInfoLog(shader))
    return shader
  }
  const vertex = compile(gl.VERTEX_SHADER, vertexSource)
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource)
  const program = gl.createProgram()
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error('OWN_RIBBON_LINK_ERROR: ' + gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const positions = [],
    columns = 96,
    rows = 40
  for (let row = rows - 1; row >= 0; row--) {
    const z0 = row / rows - 0.5,
      z1 = (row + 1) / rows - 0.5
    for (let column = 0; column < columns; column++) {
      const x0 = (column / columns) * 2 - 1,
        x1 = ((column + 1) / columns) * 2 - 1
      positions.push(x0, z0, x1, z0, x0, z1, x1, z0, x1, z1, x0, z1)
    }
  }
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW)
  const attribute = gl.getAttribLocation(program, 'a_xz')
  gl.enableVertexAttribArray(attribute)
  gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0)
  const timeLocation = gl.getUniformLocation(program, 'u_time')
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  gl.disable(gl.CULL_FACE)
  gl.clearColor(0, 0, 0, 0)
  const resize = () => {
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.max(1, Math.round(window.innerWidth * ratio))
    canvas.height = Math.max(1, Math.round(window.innerHeight * ratio))
    gl.viewport(0, 0, canvas.width, canvas.height)
  }
  resize()
  window.addEventListener('resize', resize)
  const start = performance.now()
  let frames = 0,
    time = 0,
    request = 0,
    stopped = false
  const render = (now) => {
    if (stopped) return
    time = (now - start) / 1000
    gl.uniform1f(timeLocation, time)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, positions.length / 2)
    frames++
    request = requestAnimationFrame(render)
  }
  request = requestAnimationFrame(render)
  Object.defineProperty(canvas, 'ownRibbonSnapshot', {
    get() {
      return Object.freeze({
        time,
        uniformTime: gl.getUniform(program, timeLocation),
        frames,
        vertices: positions.length / 2,
        bufferBytes: positions.length * 4,
        width: canvas.width,
        height: canvas.height,
        shaderLinked: gl.getProgramParameter(program, gl.LINK_STATUS),
        glError: gl.getError(),
        clock: 'monotonic-performance',
        originalShaderRecovered: false,
      })
    },
  })
  window.addEventListener(
    'pagehide',
    () => {
      stopped = true
      cancelAnimationFrame(request)
      window.removeEventListener('resize', resize)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
    },
    { once: true },
  )
}
