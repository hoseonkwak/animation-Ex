/* global document */
let seed = 0
const shape = document.querySelector('.blob')
function draw(extra = 0) {
  const points = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4,
      r = 85 + Math.sin(i * 2.7 + seed + extra) * 25
    return [160 + Math.cos(a) * r, 140 + Math.sin(a) * r]
  })
  let d = 'M ' + points[0].join(' ')
  for (let i = 1; i <= 8; i++) {
    const prev = points[i - 1],
      next = points[i % 8],
      mid = [(prev[0] + next[0]) / 2, (prev[1] + next[1]) / 2]
    d += ' Q ' + prev.join(' ') + ' ' + mid.join(' ')
  }
  shape.setAttribute('d', d + ' Z')
}
document.querySelector('.regenerate').addEventListener('click', () => {
  seed += 1.3
  draw()
})
shape.addEventListener('pointerenter', () => draw(0.8))
shape.addEventListener('pointerleave', () => draw())
draw()
