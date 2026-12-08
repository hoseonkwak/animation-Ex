/* global window, document, performance, requestAnimationFrame, queueMicrotask */
/*!
 * Independent WebGL field bridge v1.0.0
 * Copyright (c) 2026 Kwak Motion Lab contributors. MIT License.
 * No p5.js source copied. This is a narrow shader/quad backend, not p5/Perlin/renderer recovery.
 */
;(() => {
  'use strict'
  const W = window,
    identity = new Float32Array([
      1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
    ])
  const S = {
    canvas: null,
    gl: null,
    width: 0,
    height: 0,
    frames: 0,
    start: 0,
    current: null,
    seed: null,
    mode: 'center',
    stroke: false,
    lastUniforms: {},
    unusedUniforms: [],
    budget: 512000,
  }
  const finite = (n) => typeof n === 'number' && Number.isFinite(n)
  const fail = (message) => {
    throw new Error('INDEPENDENT_WEBGL_FIELD_' + message)
  }
  const allowed = new Set([
    'uTime',
    'uSpeedColor',
    'uResolution',
    'uColor1',
    'uColor2',
    'uColor3',
    'uColor4',
    'uColor5',
    'uLowGpu',
    'uVeryLowGpu',
  ])
  const hex = (value) => {
    if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value))
      fail('BACKGROUND_FORMAT')
    return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
  }
  W.WEBGL = 'independent-webgl-field'
  W.CENTER = 'center'
  W.createCanvas = (width, height, mode) => {
    if (
      S.canvas ||
      mode !== W.WEBGL ||
      !finite(width) ||
      !finite(height) ||
      width < 1 ||
      height < 1 ||
      width > 16384 ||
      height > 16384
    )
      fail('CANVAS_CONTRACT')
    const canvas = document.createElement('canvas'),
      main = document.createElement('main')
    main.dataset.motionWebglField = 'independent-v1'
    Object.assign(main.style, {
      position: 'fixed',
      inset: '0',
      width: '100%',
      height: '100%',
    })
    const scale = Math.min(1, Math.sqrt(S.budget / (width * height)))
    canvas.width = Math.max(1, Math.floor(width * scale))
    canvas.height = Math.max(1, Math.floor(height * scale))
    Object.assign(canvas.style, {
      display: 'block',
      width: width + 'px',
      height: height + 'px',
    })
    main.appendChild(canvas)
    document.body.appendChild(main)
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
    })
    if (!gl) fail('WEBGL_UNAVAILABLE')
    Object.assign(S, { canvas, gl, width, height })
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
    gl.disable(gl.BLEND)
    return canvas
  }
  W.noiseSeed = (value) => {
    if (!finite(value)) fail('SEED_FORMAT')
    S.seed = value
  }
  W.rectMode = (value) => {
    if (value !== W.CENTER) fail('RECT_MODE_UNSUPPORTED')
    S.mode = value
  }
  W.noStroke = () => {
    S.stroke = false
  }
  W.millis = () => performance.now() - S.start
  W.background = (value) => {
    if (!S.gl) fail('CANVAS_NOT_CREATED')
    const c = hex(value)
    S.gl.clearColor(c[0], c[1], c[2], 1)
    S.gl.clear(S.gl.COLOR_BUFFER_BIT)
  }
  W.createShader = (vertexSource, fragmentSource) => {
    const gl = S.gl
    if (
      !gl ||
      typeof vertexSource !== 'string' ||
      typeof fragmentSource !== 'string'
    )
      fail('SHADER_CONTRACT')
    const compile = (type, text) => {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, text)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        fail('SHADER_COMPILE ' + gl.getShaderInfoLog(shader))
      return shader
    }
    const vertex = compile(gl.VERTEX_SHADER, vertexSource),
      fragment = compile(gl.FRAGMENT_SHADER, fragmentSource),
      program = gl.createProgram()
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      fail('PROGRAM_LINK ' + gl.getProgramInfoLog(program))
    gl.deleteShader(vertex)
    gl.deleteShader(fragment)
    const types = new Map(),
      locations = new Map()
    for (
      let i = 0;
      i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      i++
    ) {
      const u = gl.getActiveUniform(program, i)
      types.set(u.name, u.type)
      locations.set(u.name, gl.getUniformLocation(program, u.name))
    }
    const position = gl.getAttribLocation(program, 'aPosition')
    if (position < 0) fail('POSITION_ATTRIBUTE_MISSING')
    const buffer = gl.createBuffer()
    const object = {
      program,
      position,
      buffer,
      types,
      locations,
      setUniform(name, value) {
        if (!allowed.has(name)) fail('UNIFORM_UNSUPPORTED ' + name)
        S.lastUniforms[name] = Array.isArray(value) ? value.slice() : value
        if (!locations.has(name)) {
          if (!S.unusedUniforms.includes(name)) S.unusedUniforms.push(name)
          return
        }
        gl.useProgram(program)
        const location = locations.get(name),
          type = types.get(name)
        if (name === 'uResolution') {
          if (
            !Array.isArray(value) ||
            value.length !== 2 ||
            !value.every(finite)
          )
            fail('RESOLUTION_FORMAT')
          // gl_FragCoord and uResolution must share backing-pixel units under the explicit pixel budget.
          gl.uniform2f(location, S.canvas.width, S.canvas.height)
          return
        }
        if (type === gl.FLOAT) {
          if (!finite(value)) fail('FLOAT_UNIFORM')
          gl.uniform1f(location, value)
        } else if (type === gl.FLOAT_VEC3) {
          if (
            !Array.isArray(value) ||
            value.length !== 3 ||
            !value.every(finite)
          )
            fail('VEC3_UNIFORM')
          gl.uniform3fv(location, value)
        } else if (type === gl.BOOL) {
          if (typeof value !== 'boolean') fail('BOOL_UNIFORM')
          gl.uniform1i(location, value ? 1 : 0)
        } else fail('UNIFORM_TYPE ' + name)
      },
    }
    return object
  }
  W.shader = (object) => {
    if (!object?.program || !S.gl) fail('ACTIVE_SHADER_CONTRACT')
    S.current = object
    const gl = S.gl
    gl.useProgram(object.program)
    for (const name of ['uProjectionMatrix', 'uModelViewMatrix'])
      if (object.locations.has(name))
        gl.uniformMatrix4fv(object.locations.get(name), false, identity)
  }
  W.rect = (x, y, width, height) => {
    if (
      ![x, y, width, height].every(finite) ||
      !S.current ||
      S.mode !== 'center'
    )
      fail('RECT_CONTRACT')
    const gl = S.gl,
      p = S.current,
      l = ((x - width / 2) * 2) / S.width,
      r = ((x + width / 2) * 2) / S.width,
      t = (-(y - height / 2) * 2) / S.height,
      b = (-(y + height / 2) * 2) / S.height
    gl.useProgram(p.program)
    gl.bindBuffer(gl.ARRAY_BUFFER, p.buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([l, t, 0, r, t, 0, l, b, 0, l, b, 0, r, t, 0, r, b, 0]),
      gl.DYNAMIC_DRAW,
    )
    gl.enableVertexAttribArray(p.position)
    gl.vertexAttribPointer(p.position, 3, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
    const error = gl.getError()
    if (error !== gl.NO_ERROR) fail('GL_ERROR ' + error)
    S.frames++
    S.canvas.dataset.motionFieldFrames = String(S.frames)
  }
  W.__motionWebglFieldBridge = {
    getInfo: () => ({
      backend: 'independent-webgl-field-v1',
      originalP5SourceCopied: false,
      p5RendererRecovered: false,
      perlinNoiseImplemented: false,
      recordedUnusedNoiseSeed: S.seed,
      frames: S.frames,
      requestedSize: [S.width, S.height],
      backingSize: [S.canvas?.width ?? 0, S.canvas?.height ?? 0],
      pixelBudget: S.budget,
      uniforms: JSON.parse(JSON.stringify(S.lastUniforms)),
      unusedUniforms: S.unusedUniforms.slice(),
    }),
  }
  const begin = () => {
    if (typeof W.setup !== 'function' || typeof W.draw !== 'function')
      fail('APP_ENTRYPOINTS_MISSING')
    S.start = performance.now()
    W.setup()
    const loop = () => {
      W.draw()
      requestAnimationFrame(loop)
    }
    loop()
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', begin, { once: true })
  else queueMicrotask(begin)
})()
