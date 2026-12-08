/* Independent SVG scenery by Kwak Motion Lab; no original SVG geometry, CSS or app implementation copied. */
const svg = document.getElementById('world'),
  phase = document.getElementById('phase'),
  play = document.getElementById('play'),
  label = document.getElementById('phase-label'),
  sun = document.getElementById('sun'),
  moon = document.getElementById('moon'),
  stars = document.getElementById('stars'),
  deer = document.getElementById('deer')
const NS = 'http://www.w3.org/2000/svg',
  W = 1000
let H = 600,
  time = 0,
  last = performance.now(),
  playing = !matchMedia('(prefers-reduced-motion:reduce)').matches,
  request
const palettes = [
  ['#82c7ec', '#fff0bd', '#779da6', '#4e8188', '#315f69', '#8ec4cd', '#426875'],
  ['#a16b97', '#ffc18c', '#807e9b', '#646f87', '#384f66', '#a28b9c', '#4d596e'],
  ['#08162d', '#344363', '#29384f', '#243b50', '#1b3041', '#354b63', '#192c3a'],
  ['#7e7b9c', '#f6c8ae', '#8b8c9d', '#677b88', '#3c6068', '#8c9da8', '#42636f'],
  ['#82c7ec', '#fff0bd', '#779da6', '#4e8188', '#315f69', '#8ec4cd', '#426875'],
]
const mix = (a, b, t) => {
  const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
    aa = n(a),
    bb = n(b)
  return `rgb(${aa.map((v, i) => Math.round(v + (bb[i] - v) * t)).join(',')})`
}
const circle = (parent, x, y, r) => {
  const el = document.createElementNS(NS, 'circle')
  el.setAttribute('cx', x)
  el.setAttribute('cy', y)
  el.setAttribute('r', r)
  parent.appendChild(el)
  return el
}
let seed = 3213
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
const starPoints = Array.from({ length: 64 }, () => ({
  el: circle(stars, random() * W, 0, random() * 1.8 + 1),
  fraction: random() * 0.49,
  offset: random() * 6,
}))
const fireflyGroup = document.getElementById('fireflies'),
  flies = Array.from({ length: 18 }, () => ({
    el: circle(fireflyGroup, 0, 0, random() * 2 + 1.2),
    x: W * (0.48 + random() * 0.48),
    y: random() * 0.2,
    offset: random() * 6,
  }))
const rippleGroup = document.getElementById('ripples'),
  ripples = Array.from({ length: 12 }, () => {
    const el = document.createElementNS(NS, 'path')
    rippleGroup.appendChild(el)
    return el
  })
const path = (id, d) => document.getElementById(id).setAttribute('d', d)
const resize = () => {
  H = (W * innerHeight) / innerWidth
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  document.getElementById('sky').setAttribute('height', H)
  path(
    'mountain-far',
    `M0 ${H * 0.55} 0 ${H * 0.46} 160 ${H * 0.25} 340 ${H * 0.48} 510 ${H * 0.3} 730 ${H * 0.48} 890 ${H * 0.23} 1000 ${H * 0.42}V${H * 0.7}H0Z`,
  )
  path(
    'mountain-mid',
    `M0 ${H * 0.57} 80 ${H * 0.42} 280 ${H * 0.55} 470 ${H * 0.4} 680 ${H * 0.55} 820 ${H * 0.39} 1000 ${H * 0.55}V${H * 0.73}H0Z`,
  )
  path(
    'mountain-near',
    `M0 ${H * 0.63} 210 ${H * 0.54} 370 ${H * 0.62} 620 ${H * 0.49} 790 ${H * 0.61} 1000 ${H * 0.51}V${H * 0.8}H0Z`,
  )
  path('lake', `M0 ${H * 0.65}Q500 ${H * 0.55} 1000 ${H * 0.64}V${H}H0Z`)
  path('left-bank', `M0 ${H * 0.72}Q140 ${H * 0.7} 300 ${H * 0.88}L430 ${H}H0Z`)
  path('right-bank', `M1000 ${H * 0.6}Q860 ${H * 0.7} 640 ${H * 0.77}L490 ${H}H1000Z`)
  document
    .getElementById('tree')
    .setAttribute('transform', `translate(100 ${H * 0.86}) scale(${H > 1000 ? 1.35 : 1})`)
  deer.setAttribute('transform', `translate(795 ${H * 0.76}) scale(${H > 1000 ? 1.35 : 1})`)
  for (const s of starPoints) s.el.setAttribute('cy', H * s.fraction)
  render()
}
function render() {
  const fraction = time / 60,
    theta = Math.PI / 2 + fraction * Math.PI * 2,
    night = Math.max(0, -Math.sin(theta)),
    quarter = Math.floor(fraction * 4),
    blend = fraction * 4 - quarter,
    a = palettes[quarter],
    b = palettes[quarter + 1],
    colors = a.map((v, i) => mix(v, b[i], blend))
  document.getElementById('sky-top').setAttribute('stop-color', colors[0])
  document.getElementById('sky-bottom').setAttribute('stop-color', colors[1])
  for (const [i, id] of ['mountain-far', 'mountain-mid', 'mountain-near'].entries())
    document.getElementById(id).setAttribute('fill', colors[i + 2])
  document.getElementById('water-top').setAttribute('stop-color', colors[5])
  document.getElementById('water-bottom').setAttribute('stop-color', colors[6])
  sun.setAttribute('cx', 500 + Math.cos(theta) * 430)
  sun.setAttribute('cy', H * 0.58 - Math.sin(theta) * H * 0.32)
  sun.setAttribute('opacity', Math.max(0, Math.sin(theta) * 2 + 0.2))
  moon.setAttribute(
    'transform',
    `translate(${500 - Math.cos(theta) * 380} ${H * 0.58 + Math.sin(theta) * H * 0.32})`,
  )
  moon.setAttribute('opacity', night)
  stars.setAttribute('opacity', night)
  for (const s of starPoints)
    s.el.setAttribute('opacity', 0.45 + 0.5 * Math.pow(Math.sin(time * 1.4 + s.offset), 2))
  for (const [i, el] of [...document.querySelectorAll('.cloud')].entries())
    el.setAttribute(
      'transform',
      `translate(${((time * 12 + i * 590) % 1400) - 180} ${H * (0.2 + i * 0.07)})`,
    )
  document.getElementById('clouds').setAttribute('opacity', 0.58 - night * 0.4)
  for (const [i, el] of ripples.entries()) {
    const y = H * (0.68 + i * 0.022),
      center = 500 + Math.sin(time * 0.8 + i) * 50,
      length = 30 + i * 13
    el.setAttribute(
      'd',
      `M${center - length} ${y}q${length} ${Math.sin(time + i) * 4} ${length * 2} 0`,
    )
    el.setAttribute('opacity', 0.2 + 0.35 * (1 - night))
  }
  for (const f of flies) {
    f.el.setAttribute('cx', f.x + Math.sin(time + f.offset) * 24)
    f.el.setAttribute('cy', H * (0.69 + f.y) + Math.cos(time * 1.4 + f.offset) * 18)
    f.el.setAttribute('opacity', night * (0.4 + 0.6 * Math.pow(Math.sin(time * 2 + f.offset), 2)))
  }
  document
    .getElementById('deer-body')
    .setAttribute('transform', `translate(0 ${Math.sin(time * 1.9) * 1.1})`)
  svg.setAttribute('data-phase', fraction.toFixed(6))
  phase.value = String(Math.round(fraction * 100))
  label.textContent =
    fraction < 0.125 || fraction >= 0.875
      ? '정오'
      : fraction < 0.375
        ? '해질녘'
        : fraction < 0.625
          ? '자정'
          : '새벽'
  play.textContent = playing ? '일시정지' : '재생'
  play.setAttribute('aria-label', playing ? '풍경 애니메이션 일시정지' : '풍경 애니메이션 재생')
}
phase.addEventListener('input', () => {
  time = (Number(phase.value) / 100) * 60
  if (time === 60) time = 0
  playing = false
  render()
})
play.addEventListener('click', () => {
  playing = !playing
  last = performance.now()
  render()
})
const frame = (now) => {
  if (playing) time = (time + Math.max(0, now - last) / 1000) % 60
  last = now
  render()
  request = requestAnimationFrame(frame)
}
window.addEventListener('resize', resize)
resize()
request = requestAnimationFrame(frame)
window.addEventListener('pagehide', () => cancelAnimationFrame(request), { once: true })
