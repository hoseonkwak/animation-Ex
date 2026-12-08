// Independently authored 2026 Kwak Motion Lab, MIT. No original application code copied.
const canvas = document.querySelector('#rings')
const gl = canvas.getContext('webgl2', { alpha: false, preserveDrawingBuffer: true })
if (!gl) throw new Error('WEBGL2_REQUIRED')
const vertex = `#version 300 es
in vec2 position;
void main(){gl_Position=vec4(position,0.0,1.0);}`
const fragment = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 resolution;
uniform float phase;
uniform vec2 viewAngle;
uniform float palette;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ring(vec3 p,float radius,float thickness){return length(vec2(length(p.xz)-radius,p.y))-thickness;}
vec2 scene(vec3 p){
 vec3 a=p; a.yz=turn(.7+phase*.27)*a.yz; a.xy=turn(phase*.14)*a.xy;
 vec2 hit=vec2(ring(a,1.02,.11),0.0);
 vec3 b=p; b.xz=turn(-phase*.24)*b.xz; b.xy=turn(1.1+phase*.2)*b.xy;
 float d=ring(b,.72,.1); if(d<hit.x)hit=vec2(d,1.0);
 vec3 c=p; c.yz=turn(-.65-phase*.31)*c.yz; c.xy=turn(.5)*c.xy;
 d=ring(c,.4,.095); if(d<hit.x)hit=vec2(d,2.0);
 return hit;
}
vec3 normalAt(vec3 p){vec2 e=vec2(.001,0);return normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));}
vec3 tint(float material){
 if(palette<.5){if(material<.5)return vec3(.15,.82,.93);if(material<1.5)return vec3(.9,.28,.55);return vec3(1.,.78,.33);}
 if(palette<1.5){if(material<.5)return vec3(.6,.45,1.);if(material<1.5)return vec3(.3,.95,.65);return vec3(1.,.5,.2);}
 if(material<.5)return vec3(.95,.95,1.);if(material<1.5)return vec3(.4,.6,.9);return vec3(.9,.65,.35);
}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y);
 vec3 ro=vec3(0,0,4.4),rd=normalize(vec3(uv,-1.65));
 ro.xz=turn(viewAngle.x)*ro.xz;rd.xz=turn(viewAngle.x)*rd.xz;
 ro.yz=turn(viewAngle.y)*ro.yz;rd.yz=turn(viewAngle.y)*rd.yz;
 float travel=0.;vec2 hit; bool found=false;
 for(int i=0;i<90;i++){vec3 p=ro+rd*travel;hit=scene(p);if(hit.x<.001){found=true;break;}travel+=hit.x;if(travel>7.)break;}
 vec3 bg=mix(vec3(.018,.027,.052),vec3(.045,.065,.105),1.-smoothstep(0.,.8,length(uv)));
 vec3 result=bg;
 if(found){vec3 p=ro+rd*travel,n=normalAt(p),light=normalize(vec3(-.6,1.,1.7));float diffuse=max(dot(n,light),0.);float spec=pow(max(dot(reflect(-light,n),-rd),0.),42.);float rim=pow(1.-max(dot(n,-rd),0.),3.);result=tint(hit.y)*(.2+.72*diffuse)+spec*.7+rim*.13;}
 color=vec4(pow(result,vec3(.88)),1.);
}`
function shader(type, source) {
  const value = gl.createShader(type)
  gl.shaderSource(value, source)
  gl.compileShader(value)
  if (!gl.getShaderParameter(value, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(value))
  return value
}
const program = gl.createProgram()
gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex))
gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment))
gl.linkProgram(program)
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
gl.useProgram(program)
const buffer = gl.createBuffer()
gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
gl.bufferData(
  gl.ARRAY_BUFFER,
  new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
  gl.STATIC_DRAW,
)
const position = gl.getAttribLocation(program, 'position')
gl.enableVertexAttribArray(position)
gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
const locations = Object.fromEntries(
  ['resolution', 'phase', 'viewAngle', 'palette'].map((key) => [
    key,
    gl.getUniformLocation(program, key),
  ]),
)
let phase = 0
let palette = 0
let paused = false
let frameCount = 0
let yaw = 0.1
let pitch = -0.15
let drag = null
let previous = performance.now()
let animationId
let dirty = true
function render() {
  const width = Math.max(1, Math.round(canvas.getBoundingClientRect().width))
  if (canvas.width !== width || canvas.height !== width) {
    canvas.width = width
    canvas.height = width
  }
  gl.viewport(0, 0, canvas.width, canvas.height)
  gl.uniform2f(locations.resolution, canvas.width, canvas.height)
  gl.uniform1f(locations.phase, phase)
  gl.uniform2f(locations.viewAngle, yaw, pitch)
  gl.uniform1f(locations.palette, palette)
  gl.drawArrays(gl.TRIANGLES, 0, 6)
  frameCount++
  dirty = false
}
function animate(now) {
  const delta = Math.min((now - previous) / 1000, 0.05)
  previous = now
  if (!paused) {
    phase += delta
    dirty = true
  }
  if (dirty) render()
  animationId = requestAnimationFrame(animate)
}
canvas.addEventListener('pointerdown', (event) => {
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
  canvas.setPointerCapture(event.pointerId)
})
canvas.addEventListener('pointermove', (event) => {
  if (!drag || drag.id !== event.pointerId) return
  yaw += (event.clientX - drag.x) * 0.008
  pitch = Math.max(-0.8, Math.min(0.8, pitch + (event.clientY - drag.y) * 0.008))
  drag.x = event.clientX
  drag.y = event.clientY
  dirty = true
})
function endDrag() {
  drag = null
}
canvas.addEventListener('pointerup', endDrag)
canvas.addEventListener('pointercancel', endDrag)
canvas.addEventListener('lostpointercapture', endDrag)
document.querySelector('#pause').addEventListener('click', (event) => {
  paused = !paused
  event.currentTarget.setAttribute('aria-pressed', String(paused))
  event.currentTarget.textContent = paused ? '다시 재생' : '일시정지'
})
document.querySelector('#colors').addEventListener('click', () => {
  palette = (palette + 1) % 3
  dirty = true
})
window.addEventListener('resize', () => {
  dirty = true
})
window.addEventListener(
  'pagehide',
  () => {
    cancelAnimationFrame(animationId)
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
  },
  { once: true },
)
Object.defineProperty(window, 'motionLabRings', {
  value: { inspect: () => ({ phase, palette, paused, frameCount, yaw, pitch, dragging: !!drag }) },
})
render()
animationId = requestAnimationFrame(animate)
