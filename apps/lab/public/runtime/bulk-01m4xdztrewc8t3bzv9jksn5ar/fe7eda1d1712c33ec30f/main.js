const canvas = document.querySelector('canvas'),
  gl = canvas.getContext('webgl')
if (!gl) throw Error('WEBGL_UNAVAILABLE')
let yaw = 0
canvas.onpointermove = (e) => {
  const r = canvas.getBoundingClientRect()
  yaw = ((e.clientX - r.left) / r.width - 0.5) * 0.9
}
const vertex =
  'attribute vec3 position;attribute vec3 color;attribute vec3 normal;attribute float particle;uniform float time;uniform float aspect;uniform float yaw;varying vec3 vColor;varying float vParticle;void main(){vec3 p=position;if(particle>.5){p.y+=mod(time*.45+position.y,1.7);p.x+=sin(time*2.+position.y*9.)*.12;}float a=sin(time*.25)*.18+yaw;mat3 turn=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a));p=turn*p;vec3 n=turn*normal;float d=p.z+6.;gl_Position=vec4(p.x*2./aspect,p.y*2.,d*.6-1.,d);gl_PointSize=28./d*3.;vColor=color*(particle>.5?1.:.4+.6*max(0.,dot(n,normalize(vec3(-1.,1.,-2.)))));vParticle=particle;}'
const fragment =
  'precision mediump float;varying vec3 vColor;varying float vParticle;void main(){float alpha=1.;if(vParticle>.5){float d=length(gl_PointCoord-.5);if(d>.5)discard;alpha=(.5-d)*.7;}gl_FragColor=vec4(vColor,alpha);}'
function shader(type, code) {
  const s = gl.createShader(type)
  gl.shaderSource(s, code)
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
const vertices = []
function sphere(cx, cy, cz, rx, ry, rz, c) {
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 20; j++)
      for (const [u, v] of [
        [i, j],
        [i + 1, j],
        [i, j + 1],
        [i, j + 1],
        [i + 1, j],
        [i + 1, j + 1],
      ]) {
        const a = (u / 14) * Math.PI,
          b = (v / 20) * Math.PI * 2,
          n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]
        vertices.push(cx + n[0] * rx, cy + n[1] * ry, cz + n[2] * rz, ...c, ...n, 0)
      }
}
sphere(0, 0.15, 0, 0.7, 0.95, 0.65, [0.85, 0.61, 0.45])
sphere(0, -1.1, 0.2, 1.2, 0.6, 0.55, [0.23, 0.37, 0.52])
sphere(-0.72, 0.12, 0, 0.12, 0.25, 0.16, [0.78, 0.53, 0.4])
sphere(0.72, 0.12, 0, 0.12, 0.25, 0.16, [0.78, 0.53, 0.4])
sphere(0, 0.02, -0.64, 0.16, 0.27, 0.22, [0.86, 0.6, 0.43])
sphere(-0.25, 0.28, -0.58, 0.07, 0.06, 0.04, [0.08, 0.1, 0.14])
sphere(0.25, 0.28, -0.58, 0.07, 0.06, 0.04, [0.08, 0.1, 0.14])
sphere(0, 0.95, 0, 0.79, 0.25, 0.7, [0.2, 0.25, 0.32])
sphere(0, 1.12, 0, 0.57, 0.35, 0.5, [0.24, 0.3, 0.39])
sphere(0.13, -0.35, -0.6, 0.24, 0.045, 0.05, [0.35, 0.18, 0.18])
sphere(0.57, -0.36, -0.7, 0.42, 0.04, 0.04, [0.9, 0.9, 0.8])
sphere(1, -0.36, -0.7, 0.07, 0.05, 0.05, [1, 0.35, 0.12])
const meshCount = vertices.length / 10
for (let i = 0; i < 25; i++)
  vertices.push(
    1 + Math.sin(i) * 0.04,
    -0.3 + i * 0.067,
    -0.7 + Math.cos(i) * 0.05,
    0.78,
    0.82,
    0.9,
    0,
    1,
    0,
    1,
  )
const buffer = gl.createBuffer()
gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
for (const [name, size, offset] of [
  ['position', 3, 0],
  ['color', 3, 3],
  ['normal', 3, 6],
  ['particle', 1, 9],
]) {
  const location = gl.getAttribLocation(program, name)
  gl.enableVertexAttribArray(location)
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 40, offset * 4)
}
const time = gl.getUniformLocation(program, 'time'),
  aspect = gl.getUniformLocation(program, 'aspect'),
  angle = gl.getUniformLocation(program, 'yaw')
function resize() {
  canvas.width = Math.round(canvas.clientWidth * devicePixelRatio)
  canvas.height = Math.round(360 * devicePixelRatio)
  gl.viewport(0, 0, canvas.width, canvas.height)
}
resize()
addEventListener('resize', resize)
gl.enable(gl.DEPTH_TEST)
gl.enable(gl.BLEND)
gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
const start = performance.now()
function draw(now) {
  gl.clearColor(0.07, 0.12, 0.2, 1)
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  gl.uniform1f(time, (now - start) / 1000)
  gl.uniform1f(aspect, canvas.width / canvas.height)
  gl.uniform1f(angle, yaw)
  gl.drawArrays(gl.TRIANGLES, 0, meshCount)
  gl.depthMask(false)
  gl.drawArrays(gl.POINTS, meshCount, 25)
  gl.depthMask(true)
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
