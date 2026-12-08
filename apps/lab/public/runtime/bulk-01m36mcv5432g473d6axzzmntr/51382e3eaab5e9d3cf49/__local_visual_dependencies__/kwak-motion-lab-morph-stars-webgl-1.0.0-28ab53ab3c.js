/* Independent source-specific WebGL command backend, Copyright (c) 2026 Kwak Motion Lab. MIT. No regl implementation copied. */
/* global window, document, requestAnimationFrame, cancelAnimationFrame */
;(() => {
  window.createREGL = function createStarCommandBackend() {
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-label', '원과 별로 변하는 WebGL 패턴')
    canvas.style.cssText = 'display:block;width:100vw;height:100vh'
    document.body.appendChild(canvas)
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
    })
    if (!gl) throw new Error('WEBGL_NOT_AVAILABLE')
    let tick = 0,
      request = 0,
      current = null
    const resources = []
    const compile = (type, source) => {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader))
      resources.push(['shader', shader])
      return shader
    }
    const command = (options) => {
      const program = gl.createProgram()
      gl.attachShader(program, compile(gl.VERTEX_SHADER, options.vert))
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, options.frag))
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw new Error(gl.getProgramInfoLog(program))
      resources.push(['program', program])
      const buffer = gl.createBuffer()
      resources.push(['buffer', buffer])
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(options.attributes.position.flat()),
        gl.STATIC_DRAW,
      )
      const position = gl.getAttribLocation(program, 'position')
      const uniforms = Object.entries(options.uniforms).map(([name, value]) => ({
        name,
        value,
        location: gl.getUniformLocation(program, name),
      }))
      return () => {
        if (!current) throw new Error('DRAW_OUTSIDE_FRAME')
        gl.useProgram(program)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.enableVertexAttribArray(position)
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
        for (const uniform of uniforms) {
          if (uniform.location === null) continue
          const value = typeof uniform.value === 'function' ? uniform.value(current) : uniform.value
          if (Array.isArray(value) && value.length === 3) gl.uniform3fv(uniform.location, value)
          else if (typeof value === 'number') gl.uniform1f(uniform.location, value)
          else throw new Error('UNSUPPORTED_STAR_UNIFORM_' + uniform.name)
        }
        gl.drawArrays(gl.TRIANGLES, 0, options.count)
      }
    }
    command.clear = ({ color, depth }) => {
      gl.clearColor(...color)
      gl.clearDepth(depth)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    }
    command.frame = (callback) => {
      const frame = () => {
        if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
          canvas.width = window.innerWidth
          canvas.height = window.innerHeight
        }
        gl.viewport(0, 0, canvas.width, canvas.height)
        current = { tick: tick++, viewportWidth: canvas.width, viewportHeight: canvas.height }
        callback(current)
        current = null
        request = requestAnimationFrame(frame)
      }
      request = requestAnimationFrame(frame)
    }
    window.addEventListener(
      'pagehide',
      () => {
        cancelAnimationFrame(request)
        for (const [type, object] of resources) {
          if (type === 'shader') gl.deleteShader(object)
          if (type === 'program') gl.deleteProgram(object)
          if (type === 'buffer') gl.deleteBuffer(object)
        }
      },
      { once: true },
    )
    return command
  }
})()
