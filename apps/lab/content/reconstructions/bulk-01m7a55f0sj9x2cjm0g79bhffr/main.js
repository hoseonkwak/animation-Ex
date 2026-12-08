const canvas = document.querySelector('canvas')
const gl = canvas.getContext('webgl', { antialias: true, alpha: false })
if (!gl) {
  document.querySelector('#unsupported').hidden = false
  document.querySelector('#pause').disabled = true
} else {
  const vertex = `attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}`
  const fragment = `precision highp float;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float time;
float field(vec2 p){
  float h=.48+.18*sin(p.x*2.7+time*.33)+.16*cos(p.y*2.9-time*.28)+.12*sin(p.x*2.1+p.y*2.5+time*.16);
  for(int i=0;i<6;i++){
    float n=float(i);
    vec2 c=vec2(sin(n*2.35+time*.13),cos(n*1.72-time*.11))*vec2(2.15,1.35);
    vec2 d=p-c;
    h+=.19*exp(-dot(d,d)*3.1);
  }
  return clamp(h,0.,.999);
}
vec3 palette(float k){
  if(k<1.)return vec3(.15,.13,.36);
  if(k<2.)return vec3(.43,.30,.68);
  if(k<3.)return vec3(.67,.29,.78);
  if(k<4.)return vec3(.91,.34,.72);
  if(k<5.)return vec3(.35,.82,.79);
  return vec3(.99,.92,.48);
}
float paperShape(vec2 p,float angle){
  float c=cos(angle),s=sin(angle);
  p=mat2(c,-s,s,c)*p;
  p.y/=.64+.25*cos(angle*.7);
  float a=atan(p.y,p.x);
  return length(p)*(1.+.12*cos(a*3.+.6));
}
void main(){
  vec2 p=(gl_FragCoord.xy-resolution*.5)/resolution.y*3.4;
  p+=pointer*.08;
  float h=field(p),k=floor(h*6.);
  float edge=fract(h*6.);
  float behind=floor(field(p+vec2(-.035,.048)+pointer*.018)*6.);
  vec3 color=palette(k);
  color*=mix(.79,1.,smoothstep(.015,.18,edge));
  color*=behind>k?.86:1.;
  color+=vec3(.07)*smoothstep(.94,.995,edge);
  for(int i=0;i<3;i++){
    float n=float(i);
    vec2 c=vec2(sin(n*2.1+time*.16)*1.6,cos(n*2.4-time*.14)*1.05);
    float a=time*(.12+n*.04)+n*1.9;
    float radius=.27+n*.035;
    vec2 q=p-c-pointer*.055;
    float shadow=paperShape(q+vec2(-.095,.12)-pointer*.02,a);
    color*=1.-.42*(1.-smoothstep(radius-.02,radius+.07,shadow));
    float side=paperShape(q+vec2(-.018,.027),a);
    if(side<radius)color=vec3(.66,.48,.34);
    float top=paperShape(q,a);
    if(top<radius){
      color=vec3(.99,.92,.48);
      color+=vec3(.07)*smoothstep(radius-.022,radius,top)*(q.y>0.?1.:.15);
    }
  }
  gl_FragColor=vec4(color,1.);
}`
  function shader(type, source) {
    const value = gl.createShader(type)
    gl.shaderSource(value, source)
    gl.compileShader(value)
    if (!gl.getShaderParameter(value, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(value))
    return value
  }
  const program = gl.createProgram()
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const attribute = gl.getAttribLocation(program, 'position')
  gl.enableVertexAttribArray(attribute)
  gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0)
  const resolution = gl.getUniformLocation(program, 'resolution')
  const time = gl.getUniformLocation(program, 'time')
  const pointer = gl.getUniformLocation(program, 'pointer')
  let x = 0,
    y = 0,
    phase = 0,
    speed = 1,
    running = true,
    last = performance.now(),
    frames = 0
  function resize() {
    const dpr = Math.min(devicePixelRatio, 1.5)
    canvas.width = Math.round(innerWidth * dpr)
    canvas.height = Math.round(innerHeight * dpr)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(resolution, canvas.width, canvas.height)
  }
  addEventListener('resize', resize)
  addEventListener('pointermove', (event) => {
    x = (event.clientX / innerWidth) * 2 - 1
    y = 1 - (event.clientY / innerHeight) * 2
  })
  document.querySelector('#pause').addEventListener('click', (event) => {
    running = !running
    canvas.dataset.running = String(running)
    event.currentTarget.setAttribute('aria-pressed', String(!running))
    event.currentTarget.textContent = running ? '일시 정지' : '다시 재생'
  })
  document.querySelector('#speed').addEventListener('input', (event) => {
    speed = Number(event.target.value)
    canvas.dataset.speed = String(speed)
  })
  resize()
  function render(now) {
    const delta = Math.min((now - last) / 1000, 0.05)
    last = now
    if (running) {
      phase += delta * speed
      frames++
      canvas.dataset.frame = String(frames)
    }
    canvas.dataset.phase = phase.toFixed(4)
    gl.uniform1f(time, phase)
    gl.uniform2f(pointer, x, y)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    requestAnimationFrame(render)
  }
  requestAnimationFrame(render)
}
