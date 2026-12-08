const moving = document.querySelector('#travelling-text')
const start = performance.now()
function draw(now) {
  moving.setAttribute('startOffset', (((now - start) / 90) % 125) - 20 + '%')
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
