/* global document, window */
const teams = [
  { code: 'ALG', name: 'Algeria', flag: '🇩🇿', lat: 28.0339, lng: 1.6596 },
  { code: 'ARG', name: 'Argentina', flag: '🇦🇷', lat: -38.4161, lng: -63.6167 },
  { code: 'AUS', name: 'Australia', flag: '🇦🇺', lat: -25.2744, lng: 133.7751 },
  { code: 'AUT', name: 'Austria', flag: '🇦🇹', lat: 47.5162, lng: 14.5501 },
  { code: 'BEL', name: 'Belgium', flag: '🇧🇪', lat: 50.5039, lng: 4.4699 },
  { code: 'BIH', name: 'Bosnia & Herzegovina', flag: '🇧🇦', lat: 43.9159, lng: 17.6791 },
  { code: 'BRA', name: 'Brazil', flag: '🇧🇷', lat: -14.235, lng: -51.9253 },
  { code: 'CAN', name: 'Canada', flag: '🇨🇦', lat: 56.1304, lng: -106.3468 },
  { code: 'CPV', name: 'Cape Verde', flag: '🇨🇻', lat: 16.5388, lng: -23.0418 },
  { code: 'COL', name: 'Colombia', flag: '🇨🇴', lat: 4.5709, lng: -74.2973 },
  { code: 'CRO', name: 'Croatia', flag: '🇭🇷', lat: 45.1, lng: 15.2 },
  { code: 'CUW', name: 'Curaçao', flag: '🇨🇼', lat: 12.1696, lng: -68.99 },
  { code: 'CZE', name: 'Czech Republic', flag: '🇨🇿', lat: 49.8175, lng: 15.473 },
  { code: 'COD', name: 'DR Congo', flag: '🇨🇩', lat: -4.0383, lng: 21.7587 },
  { code: 'ECU', name: 'Ecuador', flag: '🇪🇨', lat: -1.8312, lng: -78.1834 },
  { code: 'EGY', name: 'Egypt', flag: '🇪🇬', lat: 26.8206, lng: 30.8025 },
  { code: 'ENG', name: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', lat: 52.3555, lng: -1.1743 },
  { code: 'FRA', name: 'France', flag: '🇫🇷', lat: 46.2276, lng: 2.2137 },
  { code: 'GER', name: 'Germany', flag: '🇩🇪', lat: 51.1657, lng: 10.4515 },
  { code: 'GHA', name: 'Ghana', flag: '🇬🇭', lat: 7.9465, lng: -1.0232 },
  { code: 'HAI', name: 'Haiti', flag: '🇭🇹', lat: 18.9712, lng: -72.2852 },
  { code: 'IRN', name: 'Iran', flag: '🇮🇷', lat: 32.4279, lng: 53.688 },
  { code: 'IRQ', name: 'Iraq', flag: '🇮🇶', lat: 33.2232, lng: 43.6793 },
  { code: 'CIV', name: 'Ivory Coast', flag: '🇨🇮', lat: 7.54, lng: -5.5471 },
  { code: 'JPN', name: 'Japan', flag: '🇯🇵', lat: 36.2048, lng: 138.2529 },
  { code: 'JOR', name: 'Jordan', flag: '🇯🇴', lat: 30.5852, lng: 36.2384 },
  { code: 'MEX', name: 'Mexico', flag: '🇲🇽', lat: 23.6345, lng: -102.5528 },
  { code: 'MAR', name: 'Morocco', flag: '🇲🇦', lat: 31.7917, lng: -7.0926 },
  { code: 'NED', name: 'Netherlands', flag: '🇳🇱', lat: 52.1326, lng: 5.2913 },
  { code: 'NZL', name: 'New Zealand', flag: '🇳🇿', lat: -40.9006, lng: 174.886 },
  { code: 'NOR', name: 'Norway', flag: '🇳🇴', lat: 60.472, lng: 8.4689 },
  { code: 'PAN', name: 'Panama', flag: '🇵🇦', lat: 8.538, lng: -80.7821 },
  { code: 'PAR', name: 'Paraguay', flag: '🇵🇾', lat: -23.4425, lng: -58.4438 },
  { code: 'POR', name: 'Portugal', flag: '🇵🇹', lat: 39.3999, lng: -8.2245 },
  { code: 'QAT', name: 'Qatar', flag: '🇶🇦', lat: 25.3548, lng: 51.1839 },
  { code: 'KSA', name: 'Saudi Arabia', flag: '🇸🇦', lat: 23.8859, lng: 45.0792 },
  { code: 'SCO', name: 'Scotland', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', lat: 56.4907, lng: -4.2026 },
  { code: 'SEN', name: 'Senegal', flag: '🇸🇳', lat: 14.4974, lng: -14.4524 },
  { code: 'RSA', name: 'South Africa', flag: '🇿🇦', lat: -30.5595, lng: 22.9375 },
  { code: 'KOR', name: 'South Korea', flag: '🇰🇷', lat: 35.9078, lng: 127.7669 },
  { code: 'ESP', name: 'Spain', flag: '🇪🇸', lat: 40.4637, lng: -3.7492 },
  { code: 'SWE', name: 'Sweden', flag: '🇸🇪', lat: 60.1282, lng: 18.6435 },
  { code: 'SUI', name: 'Switzerland', flag: '🇨🇭', lat: 46.8182, lng: 8.2275 },
  { code: 'TUN', name: 'Tunisia', flag: '🇹🇳', lat: 33.8869, lng: 9.5375 },
  { code: 'TUR', name: 'Turkey', flag: '🇹🇷', lat: 38.9637, lng: 35.2433 },
  { code: 'USA', name: 'USA', flag: '🇺🇸', lat: 37.0902, lng: -95.7129 },
  { code: 'URU', name: 'Uruguay', flag: '🇺🇾', lat: -32.5228, lng: -55.7658 },
  { code: 'UZB', name: 'Uzbekistan', flag: '🇺🇿', lat: 41.3775, lng: 64.5853 },
]
const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d'),
  select = document.querySelector('select'),
  output = document.querySelector('output')
let selected = teams.find((t) => t.code === 'ESP'),
  yaw = selected.lng,
  pitch = selected.lat,
  size = 0,
  points = [],
  generation = 0,
  animating = false
for (const team of teams) {
  const option = document.createElement('option')
  option.value = team.code
  option.textContent = team.flag + ' ' + team.name
  select.append(option)
}
select.value = selected.code
function project(lat, lng) {
  const p = (lat * Math.PI) / 180,
    l = ((lng - yaw) * Math.PI) / 180,
    t = (pitch * Math.PI) / 180,
    x = Math.cos(p) * Math.sin(l),
    y = Math.sin(p),
    z = Math.cos(p) * Math.cos(l)
  return {
    x: size / 2 + x * size * 0.42,
    y: size / 2 - (y * Math.cos(t) - z * Math.sin(t)) * size * 0.42,
    z: y * Math.sin(t) + z * Math.cos(t),
  }
}
function line(points) {
  ctx.beginPath()
  let started = false
  for (const point of points) {
    if (point.z < 0) {
      started = false
      continue
    }
    if (!started) {
      ctx.moveTo(point.x, point.y)
      started = true
    } else ctx.lineTo(point.x, point.y)
  }
  ctx.stroke()
}
function draw() {
  ctx.clearRect(0, 0, size, size)
  const radius = size * 0.42,
    gradient = ctx.createRadialGradient(size * 0.4, size * 0.35, 0, size * 0.5, size * 0.5, radius)
  gradient.addColorStop(0, '#345875')
  gradient.addColorStop(1, '#152b49')
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#9ab1bf55'
  ctx.lineWidth = 1
  for (let lat = -60; lat <= 60; lat += 30)
    line(Array.from({ length: 121 }, (_, i) => project(lat, i * 3 - 180)))
  for (let lng = -180; lng < 180; lng += 30)
    line(Array.from({ length: 61 }, (_, i) => project(i * 3 - 90, lng)))
  points = teams.map((team) => ({ ...project(team.lat, team.lng), code: team.code }))
  for (const point of points.slice().sort((a, b) => a.z - b.z)) {
    if (point.z < 0) continue
    const active = point.code === selected.code
    ctx.beginPath()
    ctx.fillStyle = active ? '#ffd58c' : '#d0e4ee'
    ctx.arc(point.x, point.y, active ? 7 : 3, 0, Math.PI * 2)
    ctx.fill()
    if (active) {
      ctx.strokeStyle = '#ffe9bf'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(point.x, point.y, 13, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  output.textContent =
    selected.flag +
    ' ' +
    selected.name +
    ' · ' +
    selected.lat.toFixed(4) +
    '°, ' +
    selected.lng.toFixed(4) +
    '°'
  canvas.setAttribute(
    'aria-label',
    selected.name + ' 선택 위치, 위도 ' + selected.lat + ' 경도 ' + selected.lng,
  )
}
function choose(code) {
  const next = teams.find((t) => t.code === code)
  if (!next) return
  selected = next
  select.value = next.code
  const initialYaw = yaw,
    initialPitch = pitch,
    targetYaw = yaw + (((next.lng - yaw + 540) % 360) - 180),
    targetPitch = next.lat,
    start = window.performance.now(),
    current = ++generation
  animating = true
  function tick(now) {
    if (current !== generation) return
    const progress = Math.min(1, (now - start) / 600),
      ease = 1 - Math.pow(1 - progress, 3)
    yaw = initialYaw + (targetYaw - initialYaw) * ease
    pitch = initialPitch + (targetPitch - initialPitch) * ease
    draw()
    if (progress < 1) window.requestAnimationFrame(tick)
    else animating = false
  }
  window.requestAnimationFrame(tick)
}
select.addEventListener('change', () => choose(select.value))
canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect(),
    x = event.clientX - rect.left,
    y = event.clientY - rect.top
  const hit = points
    .filter((p) => p.z > 0)
    .map((p) => ({ ...p, d: Math.hypot(p.x - x, p.y - y) }))
    .sort((a, b) => a.d - b.d)[0]
  if (hit && hit.d < 14) choose(hit.code)
})
function resize() {
  size = canvas.getBoundingClientRect().width
  const ratio = window.devicePixelRatio || 1
  canvas.width = Math.round(size * ratio)
  canvas.height = Math.round(size * ratio)
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  draw()
}
const observer = new window.ResizeObserver(resize)
observer.observe(canvas)
resize()
window.addEventListener('pagehide', () => {
  generation++
  observer.disconnect()
})
Object.defineProperty(window, '__legacy74Globe', {
  value: () =>
    Object.freeze({
      selected: Object.freeze({ ...selected }),
      yaw,
      pitch,
      animating,
      size,
      points: Object.freeze(points.map((p) => Object.freeze({ ...p }))),
    }),
  writable: false,
  configurable: false,
})
