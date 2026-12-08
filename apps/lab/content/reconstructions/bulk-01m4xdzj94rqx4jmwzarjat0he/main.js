const canvas = document.querySelector('canvas')
const gl = canvas.getContext('webgl')
if (!gl) throw Error('WEBGL_UNAVAILABLE')
const vertex = 'attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}'
const fragment =
  'precision mediump float;uniform vec2 resolution;uniform float time;void main(){vec2 uv=(gl_FragCoord.xy-.5*resolution)/resolution.y;uv+=.06*vec2(sin(time*.5),cos(time*.4));float radius=max(length(uv),.018);float angle=atan(uv.y,uv.x);float depth=1./radius;float rings=.5+.5*sin(depth*2.-time*5.);float rails=pow(.5+.5*sin(angle*12.+time*.2),12.);vec3 base=mix(vec3(.08,.18,.35),vec3(.3,.85,.8),rings*.65+rails*.35);base*=smoothstep(.018,.1,radius);gl_FragColor=vec4(base,1.);}'
function shader(type, text) {
  const s = gl.createShader(type)
  gl.shaderSource(s, text)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
  return s
}
const program = gl.createProgram()
gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex))
gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment))
gl.linkProgram(program)
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
gl.useProgram(program)
const buffer = gl.createBuffer()
gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
gl.bufferData(
  gl.ARRAY_BUFFER,
  new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
  gl.STATIC_DRAW,
)
const attributeLocation = gl.getAttribLocation(program, 'position')
gl.enableVertexAttribArray(attributeLocation)
gl.vertexAttribPointer(attributeLocation, 2, gl.FLOAT, false, 0, 0)
const resolution = gl.getUniformLocation(program, 'resolution'),
  time = gl.getUniformLocation(program, 'time')
function resize() {
  canvas.width = Math.round(canvas.clientWidth * devicePixelRatio)
  canvas.height = Math.round(360 * devicePixelRatio)
  gl.viewport(0, 0, canvas.width, canvas.height)
}
resize()
addEventListener('resize', resize)
const start = performance.now()
function draw(now) {
  gl.uniform2f(resolution, canvas.width, canvas.height)
  gl.uniform1f(time, (now - start) / 1000)
  gl.drawArrays(gl.TRIANGLES, 0, 6)
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
