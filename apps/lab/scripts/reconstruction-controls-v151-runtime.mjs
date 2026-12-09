/* global HTMLElement, document, window, requestAnimationFrame, Event, customElements */
// Independently authored procedural WebGL car. Kwak Motion Lab, MIT. Original GLTF and model-viewer are not recovered.
export function mountOwnCarSceneV151() {
  class OwnCarScene extends HTMLElement {
    static get observedAttributes() {
      return ['camera-orbit', 'camera-target', 'exposure']
    }
    connectedCallback() {
      if (this.gl) return
      this.canvas = document.createElement('canvas')
      this.canvas.setAttribute('aria-label', '코드로 제작한 브랜드 없는 3D 자동차')
      this.appendChild(this.canvas)
      const gl = this.canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      })
      if (!gl) throw Error('OWN_CAR_WEBGL_REQUIRED')
      this.gl = gl
      const shader = (type, source) => {
        const s = gl.createShader(type)
        gl.shaderSource(s, source)
        gl.compileShader(s)
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
        return s
      }
      this.program = gl.createProgram()
      gl.attachShader(
        this.program,
        shader(
          gl.VERTEX_SHADER,
          'attribute vec3 aPosition;attribute vec3 aNormal;uniform mat4 uVP;varying vec3 vNormal;void main(){vNormal=aNormal;gl_Position=uVP*vec4(aPosition,1.0);}',
        ),
      )
      gl.attachShader(
        this.program,
        shader(
          gl.FRAGMENT_SHADER,
          'precision mediump float;varying vec3 vNormal;uniform vec3 uColor;uniform float uExposure;void main(){float light=0.38+0.62*max(dot(normalize(vNormal),normalize(vec3(-0.3,0.8,0.7))),0.0);gl_FragColor=vec4(uColor*light*(0.55+uExposure*0.45),1.0);}',
        ),
      )
      gl.linkProgram(this.program)
      if (!gl.getProgramParameter(this.program, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(this.program))
      gl.useProgram(this.program)
      this.locations = {
        position: gl.getAttribLocation(this.program, 'aPosition'),
        normal: gl.getAttribLocation(this.program, 'aNormal'),
        vp: gl.getUniformLocation(this.program, 'uVP'),
        color: gl.getUniformLocation(this.program, 'uColor'),
        exposure: gl.getUniformLocation(this.program, 'uExposure'),
      }
      this.meshes = []
      this.paint = [203 / 255, 213 / 255, 225 / 255]
      this.paintHex = '#CBD5E1'
      this.draws = 0
      const mesh = (vertices, normals, color, paint = false) => {
        const b = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
        const n = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, n)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW)
        this.meshes.push({ buffer: b, normal: n, count: vertices.length / 3, color, paint })
      }
      const triangle = (a, b, c, normal, vertices, normals) => {
        vertices.push(...a, ...b, ...c)
        normals.push(...normal, ...normal, ...normal)
      }
      const box = (x, y, z, w, h, d, color, paint = false) => {
        const v = [],
          n = [],
          p = [
            [-1, -1, -1],
            [1, -1, -1],
            [1, 1, -1],
            [-1, 1, -1],
            [-1, -1, 1],
            [1, -1, 1],
            [1, 1, 1],
            [-1, 1, 1],
          ].map((q) => [
            -9.5 + x + (q[0] * w) / 2,
            -12 + y + (q[1] * h) / 2,
            3 + z + (q[2] * d) / 2,
          ])
        for (const [a, b, c, e, normal] of [
          [0, 3, 2, 1, [0, 0, -1]],
          [4, 5, 6, 7, [0, 0, 1]],
          [0, 4, 7, 3, [-1, 0, 0]],
          [1, 2, 6, 5, [1, 0, 0]],
          [3, 7, 6, 2, [0, 1, 0]],
          [0, 1, 5, 4, [0, -1, 0]],
        ]) {
          triangle(p[a], p[b], p[c], normal, v, n)
          triangle(p[a], p[c], p[e], normal, v, n)
        }
        mesh(v, n, color, paint)
      }
      box(0, 1.1, 0, 7.6, 1.2, 3.1, [1, 1, 1], true)
      box(-0.65, 2.05, 0, 3.4, 1.3, 2.7, [1, 1, 1], true)
      box(-0.65, 2.1, 1.37, 2.8, 0.85, 0.03, [0.12, 0.22, 0.3])
      box(-0.65, 2.1, -1.37, 2.8, 0.85, 0.03, [0.12, 0.22, 0.3])
      box(1.07, 2.1, 0, 0.04, 0.85, 2.5, [0.12, 0.22, 0.3])
      box(-2.38, 2.1, 0, 0.04, 0.85, 2.5, [0.12, 0.22, 0.3])
      box(3.84, 0.85, 0, 0.12, 0.25, 3.2, [0.2, 0.23, 0.25])
      box(-3.84, 0.85, 0, 0.12, 0.25, 3.2, [0.2, 0.23, 0.25])
      for (const z of [-1, 1]) {
        box(3.87, 1.3, z, 0.06, 0.35, 0.6, [1, 0.86, 0.53])
        box(-3.87, 1.3, z, 0.06, 0.3, 0.6, [0.7, 0.12, 0.1])
      }
      const wheel = (x, z, r, half, color) => {
        const v = [],
          n = [],
          cx = -9.5 + x,
          cy = -12 + 0.65,
          cz = 3 + z
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2,
            b = ((i + 1) / 24) * Math.PI * 2,
            p = [cx + r * Math.cos(a), cy + r * Math.sin(a), cz - half],
            q = [cx + r * Math.cos(b), cy + r * Math.sin(b), cz - half],
            s = [p[0], p[1], cz + half],
            t = [q[0], q[1], cz + half],
            normal = [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0]
          triangle(p, q, t, normal, v, n)
          triangle(p, t, s, normal, v, n)
          triangle([cx, cy, cz - half], q, p, [0, 0, -1], v, n)
          triangle([cx, cy, cz + half], s, t, [0, 0, 1], v, n)
        }
        mesh(v, n, color)
      }
      for (const x of [-2.5, 2.5])
        for (const z of [-1.65, 1.65]) {
          wheel(x, z, 0.77, 0.25, [0.08, 0.09, 0.1])
          wheel(x, z + Math.sign(z) * 0.27, 0.4, 0.025, [0.62, 0.65, 0.67])
        }
      box(0, -0.17, 0, 13, 0.08, 7, [0.36, 0.39, 0.4])
      this.ownPaint = {
        pbrMetallicRoughness: {
          setBaseColorFactor: (hex) => {
            if (!/^#[0-9a-f]{6}$/i.test(hex)) throw Error('OWN_CAR_PAINT_HEX')
            this.paintHex = hex.toUpperCase()
            this.paint = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
            this.render()
          },
        },
      }
      Object.defineProperty(this, 'ownSceneSnapshot', {
        get: () =>
          Object.freeze({
            independentlyAuthored: true,
            originalGLTFRecovered: false,
            originalModelViewerUsed: false,
            paint: this.paintHex,
            paintRGB: Object.freeze([...this.paint]),
            orbit: this.getAttribute('camera-orbit'),
            target: this.getAttribute('camera-target'),
            exposure: Number(this.getAttribute('exposure')),
            width: this.canvas.width,
            height: this.canvas.height,
            meshes: this.meshes.length,
            paintMeshes: this.meshes.filter((m) => m.paint).length,
            vertices: this.meshes.reduce((s, m) => s + m.count, 0),
            draws: this.draws,
            linked: gl.getProgramParameter(this.program, gl.LINK_STATUS),
            glError: gl.getError(),
            viewProjection: Object.freeze([...(this.vp || [])]),
            camera: Object.freeze([...(this.camera || [])]),
            actualTarget: Object.freeze([...(this.target || [])]),
            radius: this.radius,
          }),
      })
      this.resize = () => this.render()
      window.addEventListener('resize', this.resize)
      requestAnimationFrame(() => {
        this.render()
        this.dispatchEvent(new Event('load'))
      })
    }
    attributeChangedCallback() {
      if (this.gl) this.render()
    }
    render() {
      const gl = this.gl
      if (!gl) return
      const w = this.clientWidth,
        h = this.clientHeight
      if (!w || !h) return
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w
        this.canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST)
      gl.useProgram(this.program)
      const parse = (s) => String(s).trim().split(/\s+/).map(parseFloat),
        orbit = parse(this.getAttribute('camera-orbit') || '0deg 50deg 50%'),
        target = parse(this.getAttribute('camera-target') || '-9.5m -12m 3m'),
        theta = (orbit[0] * Math.PI) / 180,
        phi = (orbit[1] * Math.PI) / 180,
        r = ((24 * orbit[2]) / 100) * (w <= 900 ? 1.65 : 1)
      this.radius = r
      this.target = target
      const eye = [
        target[0] + r * Math.sin(phi) * Math.sin(theta),
        target[1] + r * Math.cos(phi),
        target[2] + r * Math.sin(phi) * Math.cos(theta),
      ]
      this.camera = eye
      const norm = (a) => {
          const l = Math.hypot(...a)
          return a.map((v) => v / l)
        },
        cross = (a, b) => [
          a[1] * b[2] - a[2] * b[1],
          a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0],
        ],
        dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
        z = norm(eye.map((v, i) => v - target[i])),
        x = norm(cross([0, 1, 0], z)),
        y = cross(z, x),
        view = [
          x[0],
          y[0],
          z[0],
          0,
          x[1],
          y[1],
          z[1],
          0,
          x[2],
          y[2],
          z[2],
          0,
          -dot(x, eye),
          -dot(y, eye),
          -dot(z, eye),
          1,
        ],
        f = 1 / Math.tan(Math.PI / 8),
        near = 0.1,
        far = 100,
        proj = [
          f / (w / h),
          0,
          0,
          0,
          0,
          f,
          0,
          0,
          0,
          0,
          (far + near) / (near - far),
          -1,
          0,
          0,
          (2 * far * near) / (near - far),
          0,
        ],
        vp = new Float32Array(16)
      for (let c = 0; c < 4; c++)
        for (let row = 0; row < 4; row++)
          for (let k = 0; k < 4; k++) vp[c * 4 + row] += proj[k * 4 + row] * view[c * 4 + k]
      this.vp = vp
      gl.uniformMatrix4fv(this.locations.vp, false, vp)
      gl.uniform1f(this.locations.exposure, Number(this.getAttribute('exposure') || 1))
      for (const m of this.meshes) {
        gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer)
        gl.enableVertexAttribArray(this.locations.position)
        gl.vertexAttribPointer(this.locations.position, 3, gl.FLOAT, false, 0, 0)
        gl.bindBuffer(gl.ARRAY_BUFFER, m.normal)
        gl.enableVertexAttribArray(this.locations.normal)
        gl.vertexAttribPointer(this.locations.normal, 3, gl.FLOAT, false, 0, 0)
        gl.uniform3fv(this.locations.color, m.paint ? this.paint : m.color)
        gl.drawArrays(gl.TRIANGLES, 0, m.count)
      }
      this.draws++
    }
    disconnectedCallback() {
      window.removeEventListener('resize', this.resize)
      for (const m of this.meshes || []) {
        this.gl.deleteBuffer(m.buffer)
        this.gl.deleteBuffer(m.normal)
      }
      this.gl?.deleteProgram(this.program)
    }
  }
  customElements.define('own-car-scene', OwnCarScene)
}
