const cities = {
  서울: { temp: 22, condition: '맑음', humidity: 48, wind: 2, type: 'sunny', hours: [22, 24, 21] },
  부산: { temp: 19, condition: '비', humidity: 82, wind: 5, type: 'rainy', hours: [19, 18, 17] },
  도쿄: {
    temp: 24,
    condition: '구름 조금',
    humidity: 56,
    wind: 3,
    type: 'cloudy',
    hours: [24, 25, 22],
  },
  파리: {
    temp: 14,
    condition: '구름 많음',
    humidity: 68,
    wind: 4,
    type: 'cloudy',
    hours: [14, 16, 13],
  },
}
let city = '서울',
  fahrenheit = false
function format(temp) {
  return Math.round(fahrenheit ? (temp * 9) / 5 + 32 : temp) + '°' + (fahrenheit ? 'F' : 'C')
}
function render() {
  const data = cities[city]
  document.querySelector('#city-name').textContent = city
  document.querySelector('#temperature').textContent = format(data.temp)
  document.querySelector('#condition').textContent = data.condition
  document.querySelector('#humidity').textContent = '습도 ' + data.humidity + '%'
  document.querySelector('#wind').textContent = '바람 ' + data.wind + 'm/s'
  document.querySelector('.current-weather').className = 'current-weather ' + data.type
  document.querySelector('#forecast').replaceChildren(
    ...data.hours.map((temp, i) => {
      const column = document.createElement('div')
      column.className = 'hour'
      const time = document.createElement('small'),
        value = document.createElement('strong')
      time.textContent = [12, 15, 18][i] + '시'
      value.textContent = format(temp)
      column.append(time, value)
      return column
    }),
  )
  document
    .querySelectorAll('[data-city]')
    .forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.city === city)))
}
function choose(value) {
  const found = Object.keys(cities).find((name) => name.includes(value.trim()))
  if (!found) {
    document.querySelector('#city-status').textContent = '서울·부산·도쿄·파리 중에서 검색하세요.'
    return
  }
  city = found
  render()
  document.querySelector('#city-status').textContent = city + ' 샘플 예보를 표시합니다.'
}
document
  .querySelector('#find-city')
  .addEventListener('click', () => choose(document.querySelector('#city-query').value))
document.querySelector('#city-query').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    choose(event.target.value)
  }
})
document
  .querySelectorAll('[data-city]')
  .forEach((button) => button.addEventListener('click', () => choose(button.dataset.city)))
document.querySelector('#unit').addEventListener('click', (event) => {
  fahrenheit = !fahrenheit
  event.currentTarget.setAttribute('aria-pressed', String(fahrenheit))
  event.currentTarget.textContent = fahrenheit ? '°F → °C' : '°C → °F'
  render()
})
document
  .querySelectorAll('.note-card input')
  .forEach((input) =>
    input.addEventListener(
      'change',
      () =>
        (document.querySelector('#note-count').textContent =
          '완료 ' + document.querySelectorAll('.note-card input:checked').length + ' / 2'),
    ),
  )
document.querySelector('#focus-mode').addEventListener('click', (event) => {
  const focused = document.querySelector('.weather-dashboard').classList.toggle('focused')
  event.currentTarget.setAttribute('aria-pressed', String(focused))
  event.currentTarget.textContent = focused ? '집중 모드 해제' : '집중 모드'
})
function clock() {
  const now = new Date()
  document.querySelector('#clock').textContent = now.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  document.querySelector('#today').textContent = now.toLocaleDateString('ko-KR', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
}
render()
clock()
setInterval(clock, 1000)
