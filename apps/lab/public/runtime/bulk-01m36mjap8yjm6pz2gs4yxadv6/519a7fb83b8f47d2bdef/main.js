function clock() {
  document.querySelector('#watch-time').textContent = new Date().toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
clock()
setInterval(clock, 1000)
