/* global document */
const cards = [...document.querySelectorAll('.blob-card')]
function outline(index, active) {
  const count = 12,
    points = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2,
        radius =
          (active ? 0.36 : 0.4) +
          Math.sin(i * (active ? 2.7 : 1.8) + index * 2.1) * (active ? 0.09 : 0.035)
      return [0.5 + Math.cos(angle) * radius, 0.5 + Math.sin(angle) * radius]
    })
  let path = 'M ' + points[0].join(' ')
  for (let i = 0; i < count; i++) {
    const a = points[(i - 1 + count) % count],
      b = points[i],
      c = points[(i + 1) % count],
      d = points[(i + 2) % count],
      first = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6],
      second = [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6]
    path += ' C ' + first.join(' ') + ' ' + second.join(' ') + ' ' + c.join(' ')
  }
  return path + ' Z'
}
cards.forEach((card, index) => {
  const mask = card.querySelector('.mask')
  function draw() {
    const active = card.matches(':hover,:focus')
    mask.setAttribute('d', outline(index, active))
    card.dataset.active = String(active)
  }
  for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur'])
    card.addEventListener(event, draw)
  draw()
})
