/* global document, window, setInterval, clearInterval */
const glyphs = [...document.querySelectorAll('.glyph')],
  clock = document.querySelector('.clock'),
  readout = document.querySelector('.clock-readout'),
  ns = 'http://www.w3.org/2000/svg'
const motifs = {
  0: [['circle', { cx: 35, cy: 80, r: 32 }]],
  1: [['rect', { x: 17, y: 0, width: 36, height: 115 }]],
  2: [
    ['circle', { cx: 35, cy: 30, r: 30 }],
    ['path', { d: 'M0 58 70 115H0Z' }],
  ],
  3: [
    ['path', { d: 'M0 0H70L0 60Z' }],
    ['circle', { cx: 35, cy: 84, r: 30 }],
  ],
  4: [
    ['path', { d: 'M70 0V60H0Z' }],
    ['rect', { x: 0, y: 58, width: 70, height: 57 }],
  ],
  5: [
    ['rect', { x: 0, y: 0, width: 70, height: 57 }],
    ['circle', { cx: 35, cy: 84, r: 30 }],
  ],
  6: [
    ['path', { d: 'M0 0 70 60H0Z' }],
    ['circle', { cx: 35, cy: 84, r: 30 }],
  ],
  7: [['path', { d: 'M0 0H70L0 115Z' }]],
  8: [
    ['circle', { cx: 35, cy: 28, r: 27 }],
    ['circle', { cx: 35, cy: 84, r: 30 }],
  ],
  9: [
    ['circle', { cx: 35, cy: 30, r: 30 }],
    ['path', { d: 'M0 58H70L0 115Z' }],
  ],
}
let renderedAt = 0,
  digits = ''
function draw() {
  const now = new Date(),
    next = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map((n) => String(n).padStart(2, '0'))
      .join('')
  renderedAt = now.getTime()
  if (next === digits) return
  digits = next
  glyphs.forEach((svg, index) => {
    if (svg.dataset.value === digits[index]) return
    svg.dataset.value = digits[index]
    const group = svg.querySelector('.shapes')
    group.replaceChildren()
    for (const [tag, attributes] of motifs[digits[index]]) {
      const shape = document.createElementNS(ns, tag)
      for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, String(value))
      shape.setAttribute('fill', 'url(#clock-gradient-' + index + ')')
      group.append(shape)
    }
  })
  const label = digits.match(/../g).join(':')
  clock.dataset.time = digits
  clock.setAttribute('aria-label', label)
  readout.textContent = label
}
draw()
const timer = setInterval(draw, 1000)
window.addEventListener('pagehide', () => clearInterval(timer))
Object.defineProperty(window, '__legacy74Clock', {
  value: () =>
    Object.freeze({
      digits,
      renderedAt,
      values: Object.freeze(glyphs.map((svg) => svg.dataset.value)),
    }),
  writable: false,
  configurable: false,
})
