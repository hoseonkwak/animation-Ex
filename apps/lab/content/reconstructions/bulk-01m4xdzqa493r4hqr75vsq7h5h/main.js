// Copyright 2026 Kwak Motion Lab. MIT. Entirely new city/geometry/renderer; original code/models/matcaps excluded.
const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d'),
  camera = { x: 0, y: 2.5, z: -12, yaw: 0, pitch: 0.035 }
const state = {
  frames: 0,
  time: 0,
  dawn: 0,
  targetDawn: 0,
  dragging: false,
  lastInput: null,
  lastFrame: null,
}
let width = 0,
  height = 0,
  scale = 1,
  last = 0,
  drag
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  color = (night, day, t, shade = 1) =>
    `rgb(${night.map((v, i) => Math.round(mix(v, day[i], t) * shade)).join(',')})`
const buildings = Array.from({ length: 12 }, (_, i) => ({
  x: (i % 2 ? -1 : 1) * (8 + (Math.floor(i / 2) % 2) * 1.5),
  z: 7 + Math.floor(i / 2) * 7,
  w: 3.2,
  d: 3.6,
  h: 6 + ((i * 7) % 8),
}))
const flowers = Array.from({ length: 14 }, (_, i) => ({
  x: (i % 2 ? -1 : 1) * 3.8,
  z: 2 + Math.floor(i / 2) * 2.7,
  phase: i * 0.73,
  h: 0.9 + (i % 3) * 0.12,
}))
const lights = Array.from({ length: 64 }, (_, i) => ({
  x: ((i * 37) % 151) / 10 - 7.5,
  y: 0.7 + (i % 7) * 0.33,
  z: (i * 17) % 39,
  phase: i * 0.81,
}))
const point = (x, y, z) => ({ x, y, z }),
  cameraPoint = (p) => {
    const dx = p.x - camera.x,
      dy = p.y - camera.y,
      dz = p.z - camera.z,
      c = Math.cos(camera.yaw),
      s = Math.sin(camera.yaw),
      x = dx * c - dz * s,
      z = dx * s + dz * c,
      cp = Math.cos(camera.pitch),
      sp = Math.sin(camera.pitch)
    return { x, y: dy * cp - z * sp, z: dy * sp + z * cp }
  }
function project(p) {
  const q = cameraPoint(p),
    f = Math.min(width, height) * 0.85
  return q.z > 0.25
    ? { x: width / 2 + (q.x * f) / q.z, y: height / 2 - (q.y * f) / q.z, z: q.z }
    : null
}
function clipNear(vertices) {
  const output = []
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i],
      b = vertices[(i + 1) % vertices.length],
      insideA = a.z >= 0.25,
      insideB = b.z >= 0.25
    if (insideA) output.push(a)
    if (insideA !== insideB) {
      const u = (0.25 - a.z) / (b.z - a.z)
      output.push({ x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), z: 0.25 })
    }
  }
  return output
}
function quad(list, vertices, night, day, shade = 1, role = 'architecture') {
  list.push({ vertices, night, day, shade, role })
}
function box(list, x, y, z, w, h, d, night, day, role = 'architecture') {
  const p = [
    point(x - w / 2, y, z - d / 2),
    point(x + w / 2, y, z - d / 2),
    point(x + w / 2, y + h, z - d / 2),
    point(x - w / 2, y + h, z - d / 2),
    point(x - w / 2, y, z + d / 2),
    point(x + w / 2, y, z + d / 2),
    point(x + w / 2, y + h, z + d / 2),
    point(x - w / 2, y + h, z + d / 2),
  ]
  for (const [indices, shade] of [
    [[0, 1, 2, 3], 0.92],
    [[1, 5, 6, 2], 0.7],
    [[5, 4, 7, 6], 0.75],
    [[4, 0, 3, 7], 0.8],
    [[3, 2, 6, 7], 1.15],
  ])
    quad(
      list,
      indices.map((i) => p[i]),
      night,
      day,
      shade,
      role,
    )
}
let staticWorld
function buildWorld(time) {
  const faces = staticWorld ? staticWorld.slice() : []
  if (!staticWorld) {
    quad(
      faces,
      [point(-34, 0, -20), point(34, 0, -20), point(34, 0, 65), point(-34, 0, 65)],
      [22, 43, 43],
      [112, 133, 106],
      1,
      'ground',
    )
    quad(
      faces,
      [
        point(-3.2, 0.015, -20),
        point(3.2, 0.015, -20),
        point(3.2, 0.015, 65),
        point(-3.2, 0.015, 65),
      ],
      [50, 65, 74],
      [185, 174, 157],
      1,
      'walkway',
    )
    for (let z = -12; z < 56; z += 3)
      quad(
        faces,
        [
          point(-3.2, 0.025, z),
          point(3.2, 0.025, z),
          point(3.2, 0.025, z + 0.07),
          point(-3.2, 0.025, z + 0.07),
        ],
        [80, 92, 95],
        [149, 144, 131],
        1,
        'paving',
      )
    for (const [i, b] of buildings.entries()) {
      box(
        faces,
        b.x,
        0,
        b.z,
        b.w,
        b.h,
        b.d,
        [41 + (i % 3) * 9, 57 + (i % 2) * 8, 75 + (i % 4) * 5],
        [159 + (i % 3) * 9, 145, 133],
        'building',
      )
      box(faces, b.x, b.h, b.z, b.w + 0.25, 0.25, b.d + 0.25, [68, 83, 99], [190, 174, 154], 'roof')
      for (let floor = 0; floor < Math.floor(b.h / 1.2); floor++)
        for (const dx of [-0.9, 0, 0.9])
          quad(
            faces,
            [
              point(b.x + dx - 0.19, 0.7 + floor * 1.2, b.z - b.d / 2 - 0.02),
              point(b.x + dx + 0.19, 0.7 + floor * 1.2, b.z - b.d / 2 - 0.02),
              point(b.x + dx + 0.19, 1.15 + floor * 1.2, b.z - b.d / 2 - 0.02),
              point(b.x + dx - 0.19, 1.15 + floor * 1.2, b.z - b.d / 2 - 0.02),
            ],
            [225, 189, 108],
            [176, 169, 139],
            1,
            'window',
          )
    }
    staticWorld = faces.slice()
  }
  for (const [i, f] of flowers.entries()) {
    const sway = Math.sin(time * 0.8 + f.phase) * 0.09,
      x = f.x + sway
    box(faces, f.x, 0, f.z, 0.055, f.h, 0.055, [61, 105, 82], [70, 124, 79], 'stem')
    quad(
      faces,
      [
        point(f.x, 0.3, f.z),
        point(f.x - 0.4, 0.6, f.z),
        point(f.x - 0.08, 0.65, f.z),
        point(f.x, 0.45, f.z),
      ],
      [57, 95, 76],
      [67, 129, 86],
      1,
      'leaf',
    )
    for (let j = 0; j < 6; j++) {
      const angle = (j * Math.PI) / 3,
        cx = x + Math.cos(angle) * 0.22,
        cy = f.h + Math.sin(angle) * 0.22
      quad(
        faces,
        [
          point(cx - 0.14, cy - 0.14, f.z - 0.035),
          point(cx + 0.14, cy - 0.14, f.z - 0.035),
          point(cx + 0.14, cy + 0.14, f.z - 0.035),
          point(cx - 0.14, cy + 0.14, f.z - 0.035),
        ],
        i % 2 ? [194, 142, 177] : [215, 184, 123],
        i % 2 ? [219, 137, 155] : [243, 188, 96],
        1,
        'petal',
      )
    }
    box(
      faces,
      x,
      f.h - 0.09,
      f.z - 0.08,
      0.17,
      0.17,
      0.09,
      [233, 218, 151],
      [255, 219, 126],
      'flower-center',
    )
  }
  return faces
}
function drawScene(now) {
  const delta = last ? Math.min(0.05, (now - last) / 1000) : 0
  last = now
  state.time += delta
  state.frames++
  state.dawn += (state.targetDawn - state.dawn) * (1 - Math.exp(-delta * 2))
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, width, height)
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, color([6, 14, 34], [130, 151, 180], state.dawn))
  sky.addColorStop(1, color([40, 61, 77], [244, 187, 137], state.dawn))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  const moon = project(point(-14, 22, 45)),
    sun = project(point(15, 13, 48)),
    focal = Math.min(width, height) * 0.85
  if (moon) {
    ctx.globalAlpha = 1 - state.dawn * 0.8
    ctx.fillStyle = '#f2edcd'
    ctx.beginPath()
    ctx.arc(moon.x, moon.y, (3.1 * focal) / moon.z, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#d5d7c5'
    for (const [dx, dy, r] of [
      [-0.7, -0.5, 0.55],
      [0.8, 0.8, 0.4],
      [-0.6, 1.3, 0.35],
    ]) {
      ctx.beginPath()
      ctx.arc(
        moon.x + (dx * focal) / moon.z,
        moon.y + (dy * focal) / moon.z,
        (r * focal) / moon.z,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  if (sun && state.dawn > 0.01) {
    ctx.globalAlpha = state.dawn
    ctx.fillStyle = '#ffe6ae'
    ctx.beginPath()
    ctx.arc(sun.x, sun.y, (3.1 * focal) / sun.z, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  const source = buildWorld(state.time),
    drawn = []
  let nearClipped = 0
  for (const face of source) {
    const raw = face.vertices.map(cameraPoint),
      points = clipNear(raw)
    if (points.length !== raw.length) nearClipped++
    if (points.length < 3) continue
    const screen = points.map((p) => ({
      x: width / 2 + (p.x * focal) / p.z,
      y: height / 2 - (p.y * focal) / p.z,
    }))
    if (
      screen.every((p) => p.x < 0) ||
      screen.every((p) => p.x > width) ||
      screen.every((p) => p.y < 0) ||
      screen.every((p) => p.y > height)
    )
      continue
    drawn.push({ ...face, screen, depth: points.reduce((s, p) => s + p.z, 0) / points.length })
  }
  drawn.sort((a, b) => b.depth - a.depth)
  for (const face of drawn) {
    ctx.beginPath()
    face.screen.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
    ctx.closePath()
    ctx.fillStyle = color(face.night, face.day, state.dawn, face.shade)
    ctx.fill()
  }
  let visibleLights = 0
  for (const lamp of lights) {
    const p = project(
      point(
        lamp.x + Math.sin(state.time * 0.6 + lamp.phase) * 0.65,
        lamp.y + Math.sin(state.time * 0.9 + lamp.phase) * 0.23,
        lamp.z,
      ),
    )
    if (!p || p.x < 0 || p.x > width || p.y < 0 || p.y > height) continue
    visibleLights++
    ctx.globalAlpha = (0.5 + 0.3 * Math.sin(state.time + lamp.phase)) * (1 - state.dawn * 0.75)
    ctx.fillStyle = '#e8e1a0'
    ctx.beginPath()
    ctx.arc(p.x, p.y, clamp(20 / p.z, 0.6, 2.1), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  state.lastFrame = {
    submittedFaces: source.length,
    visibleFaces: drawn.length,
    nearClipped,
    visibleLights,
    roles: [...new Set(drawn.map((f) => f.role))],
    moon,
    sun,
    landmarks: buildings.map((b) => project(point(b.x, b.h / 2, b.z))),
    flowerTips: flowers.map((f) =>
      project(point(f.x + Math.sin(state.time * 0.8 + f.phase) * 0.09, f.h, f.z)),
    ),
  }
  requestAnimationFrame(drawScene)
}
function input(type, event, fn) {
  const before = { ...camera }
  fn()
  camera.x = clamp(camera.x, -3.2, 3.2)
  camera.z = clamp(camera.z, -14, 16)
  camera.yaw = clamp(camera.yaw, -0.55, 0.55)
  camera.pitch = clamp(camera.pitch, -0.15, 0.24)
  state.lastInput = { type, trusted: !!event.isTrusted, before, after: { ...camera } }
}
function walk(step, side = 0) {
  camera.x += Math.sin(camera.yaw) * step + Math.cos(camera.yaw) * side
  camera.z += Math.cos(camera.yaw) * step - Math.sin(camera.yaw) * side
}
function action(name, event) {
  input(name, event, () => {
    if (name === 'forward') walk(1.2)
    if (name === 'back') walk(-1.2)
    if (name === 'left') camera.yaw -= 0.12
    if (name === 'right') camera.yaw += 0.12
  })
}
for (const button of document.querySelectorAll('[data-action]'))
  button.addEventListener('click', (event) => action(button.dataset.action, event))
document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase()
  if (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) return
  event.preventDefault()
  if (key === 'a' || key === 'd') input('strafe', event, () => walk(0, key === 'a' ? -0.8 : 0.8))
  else
    action(
      {
        w: 'forward',
        s: 'back',
        arrowup: 'forward',
        arrowdown: 'back',
        arrowleft: 'left',
        arrowright: 'right',
      }[key],
      event,
    )
})
canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return
  canvas.focus()
  canvas.setPointerCapture(event.pointerId)
  drag = { x: event.clientX, y: event.clientY, yaw: camera.yaw, pitch: camera.pitch }
  state.dragging = true
})
canvas.addEventListener('pointermove', (event) => {
  if (!state.dragging) return
  input('look', event, () => {
    camera.yaw = drag.yaw - ((event.clientX - drag.x) / width) * 1.2
    camera.pitch = drag.pitch + ((event.clientY - drag.y) / height) * 0.7
  })
})
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
  canvas.addEventListener(name, () => {
    state.dragging = false
  })
document.getElementById('dawn').addEventListener('click', (event) => {
  state.targetDawn = 1 - state.targetDawn
  event.currentTarget.setAttribute('aria-pressed', String(!!state.targetDawn))
  event.currentTarget.textContent = state.targetDawn ? '밤 보기' : '새벽 보기'
  state.lastInput = { type: 'dawn', trusted: event.isTrusted, target: state.targetDawn }
})
document
  .getElementById('reset')
  .addEventListener('click', (event) =>
    input('reset', event, () =>
      Object.assign(camera, { x: 0, y: 2.5, z: -12, yaw: 0, pitch: 0.035 }),
    ),
  )
function resize() {
  width = innerWidth
  height = innerHeight
  scale = Math.min(devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
}
window.addEventListener('resize', resize)
resize()
requestAnimationFrame(drawScene)
globalThis.__readGarden = () => ({
  state,
  camera,
  width,
  height,
  buildings,
  flowers,
  lights,
  project,
})
