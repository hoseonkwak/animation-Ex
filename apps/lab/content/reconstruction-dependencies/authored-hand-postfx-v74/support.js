/*
MIT License

Copyright (c) 2026 Kwak Motion Lab

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
// Own procedural five-finger hand and limited postprocessing, no original OBJ copied.
function NativeHandModel(material) {
  const group = new THREE.Group()
  group.name = 'independent-five-finger-hand'
  const mesh = (geo, parent, x, y, z) => {
    const m = new THREE.Mesh(geo, material)
    m.position.set(x, y, z)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }
  mesh(new THREE.BoxGeometry(72, 78, 16), group, 0, -6, 0)
  mesh(new THREE.CylinderGeometry(19, 16, 42, 8), group, 0, -65, 0)
  const digits = []
  for (const [name, x, lengths] of [
    ['index', -25, [24, 18, 13]],
    ['middle', -8, [28, 21, 14]],
    ['ring', 9, [26, 20, 13]],
    ['little', 25, [20, 16, 11]],
    ['thumb', -37, [21, 18, 13]],
  ]) {
    const finger = new THREE.Group()
    finger.name = name
    finger.position.set(x, name === 'thumb' ? -12 : 32, 0)
    if (name === 'thumb') finger.rotation.z = 0.8
    group.add(finger)
    let y = 0
    for (const [i, length] of lengths.entries()) {
      const radius = name === 'thumb' ? 8 - i : 7 - i
      mesh(new THREE.SphereGeometry(radius, 8, 4), finger, 0, y, 0)
      mesh(
        new THREE.CylinderGeometry(Math.max(3, radius - 0.6), radius, length, 8),
        finger,
        0,
        y + length / 2,
        0,
      )
      y += length
    }
    mesh(new THREE.SphereGeometry(4.5, 8, 4), finger, 0, y, 0)
    digits.push({ name, length: y, segments: lengths.length })
  }
  group.userData.independentDigits = digits
  return group
}
function NativeMultiMaterial(geometry, materials) {
  const group = new THREE.Group()
  for (const material of materials) group.add(new THREE.Mesh(geometry, material))
  return group
}
class NativeRenderPass {
  constructor(scene, camera) {
    this.scene = scene
    this.camera = camera
  }
}
class NativeFilmPass {
  constructor(noise, scan, count, gray) {
    Object.assign(this, { noise, scan, count, gray })
  }
}
const NativeRGBShiftShader = { independent: true }
class NativeShaderPass {
  constructor() {
    this.uniforms = { amount: { value: 0.003 } }
  }
}
class NativeComposer {
  constructor(renderer) {
    this.renderer = renderer
    this.passes = []
    this.frame = 0
    this.time = 0
    const size = renderer.getDrawingBufferSize(new THREE.Vector2())
    this.target = new THREE.WebGLRenderTarget(size.x, size.y)
    this.quadScene = new THREE.Scene()
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: this.target.texture },
        time: { value: 0 },
        amount: { value: 0.003 },
        noise: { value: 0.35 },
        scan: { value: 0.025 },
        count: { value: 648 },
        gray: { value: 1 },
      },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'precision highp float;varying vec2 vUv;uniform sampler2D map;uniform float time,amount,noise,scan,count,gray;float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 d=vec2(amount,0.);vec4 base=texture2D(map,vUv);vec3 rgb=vec3(texture2D(map,vUv+d).r,base.g,texture2D(map,vUv-d).b);float g=dot(rgb,vec3(.299,.587,.114));rgb=mix(rgb,vec3(g),gray);rgb+=(hash(vUv*1024.+floor(time*60.))-.5)*noise*.2;rgb+=sin(vUv.y*count*3.14159265)*scan;gl_FragColor=vec4(clamp(rgb,0.,1.),1.);}',
    })
    this.quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material))
  }
  addPass(pass) {
    this.passes.push(pass)
  }
  setSize() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2())
    this.target.setSize(s.x, s.y)
  }
  render(delta) {
    this.frame++
    this.time += delta
    const render = this.passes.find((p) => p instanceof NativeRenderPass),
      film = this.passes.find((p) => p instanceof NativeFilmPass),
      rgb = this.passes.find((p) => p instanceof NativeShaderPass)
    const u = this.material.uniforms
    u.time.value = this.time
    u.amount.value = rgb.uniforms.amount.value
    u.noise.value = film.noise
    u.scan.value = film.scan
    u.count.value = film.count
    u.gray.value = film.gray ? 1 : 0
    this.renderer.setRenderTarget(this.target)
    this.renderer.clear()
    this.renderer.render(render.scene, render.camera)
    this.sceneRenderStats = { ...this.renderer.info.render }
    this.renderer.setRenderTarget(null)
    this.renderer.clear()
    this.renderer.render(this.quadScene, this.quadCamera)
    this.postRenderStats = { ...this.renderer.info.render }
  }
}
