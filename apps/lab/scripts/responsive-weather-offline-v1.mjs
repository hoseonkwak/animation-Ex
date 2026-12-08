/* global document */
// Independently authored offline sample controller and symbols, CC0-1.0.
// This deliberately replaces an unavailable Yahoo YQL/data script, not live weather.
function weatherOfflineController(icons) {
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)]
  const samples = {
    London: {
      temp: 24,
      humidity: 56,
      pressure: 1016,
      wind: 14,
      text: 'Partly Cloudy',
      icon: 'cloud',
    },
    Seoul: { temp: 27, humidity: 48, pressure: 1012, wind: 9, text: 'Sunny', icon: 'sun' },
    Tokyo: { temp: 22, humidity: 72, pressure: 1008, wind: 18, text: 'Rain', icon: 'rain' },
    Paris: { temp: 18, humidity: 61, pressure: 1019, wind: 11, text: 'Cloudy', icon: 'cloud' },
  }
  let city = 'London',
    theme = 'blue',
    pendingTheme = 'blue',
    forecastPage = 0
  const setText = (selector, value) => {
    $(selector).textContent = String(value)
  }
  const symbol = (element, name) => {
    element.innerHTML = icons[name] ?? icons.cloud
  }
  const celsius = () => $('#unit').checked
  const temperature = (value) => (celsius() ? value : Math.round((value * 9) / 5 + 32))
  const status = document.createElement('p')
  status.id = 'motion-weather-status'
  status.setAttribute('role', 'status')
  $('#forget').after(status)
  $('#forget').textContent =
    '오프라인 샘플 날씨 UI · 실제 날씨를 조회하지 않습니다. London / Seoul / Tokyo / Paris 중 입력하세요.'
  $('#search').setAttribute('list', 'motion-weather-cities')
  const cities = document.createElement('datalist')
  cities.id = 'motion-weather-cities'
  for (const name of Object.keys(samples)) {
    const option = document.createElement('option')
    option.value = name
    cities.append(option)
  }
  $('#search').after(cities)
  for (const i of $$('.fa,.wi')) {
    const name = i.className.includes('chevron-left')
      ? 'left'
      : i.className.includes('chevron-right')
        ? 'right'
        : i.className.includes('chevron-up')
          ? 'up'
          : i.className.includes('check')
            ? 'check'
            : i.className.includes('times')
              ? 'cross'
              : i.className.includes('search')
                ? 'search'
                : i.className.includes('cog')
                  ? 'gear'
                  : i.className.includes('map-marker')
                    ? 'pin'
                    : i.className.includes('humidity')
                      ? 'drop'
                      : i.className.includes('wind')
                        ? 'wind'
                        : i.className.includes('thermometer')
                          ? 'temperature'
                          : i.className.includes('barometer')
                            ? 'gauge'
                            : i.className.includes('time')
                              ? 'clock'
                              : i.className.includes('sun')
                                ? 'sun'
                                : 'cloud'
    symbol(i, name)
  }
  for (const id of ['unit', 'atm', 'sun', 'wind']) $('#' + id).checked = true
  const render = () => {
    const data = samples[city],
      unit = celsius() ? '°C' : '°F'
    setText('#location span', city)
    setText('#date span', 'Offline sample · 19 Jul 2026')
    setText('#ctb', temperature(data.temp))
    setText('#ctbicon', unit)
    setText('#icon-temp p', data.text)
    symbol($('#icon-temp i'), data.icon)
    for (const [id, value] of Object.entries({
      hd: data.humidity + '%',
      pd: data.pressure + ' hPa',
      vd: '10 km',
      srd: '05:05',
      td: '16:05',
      ssd: '21:10',
      cd: temperature(data.temp - 1) + ' ' + unit,
      dd: '270°',
      sd: data.wind + ' km/h',
    }))
      setText('#' + id, value)
    for (const [checkbox, row] of [
      ['atm', 'atmli'],
      ['sun', 'sunli'],
      ['wind', 'windli'],
    ])
      $('#' + row).className = $('#' + checkbox).checked ? 'aswshow' : 'aswhidden'
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue']
    $$('.day10item').forEach((node, i) => {
      const high = temperature(data.temp + (i % 3) - 1),
        low = temperature(data.temp - 7 + (i % 2))
      symbol(node.querySelector('i'), i % 3 === 2 ? 'rain' : i % 3 === 1 ? 'cloud' : 'sun')
      node.querySelector('span').innerHTML = days[i] + '<br><i>' + high + '° / ' + low + '°</i>'
    })
    for (const node of [document.body, $('#main'), $('#central')]) {
      node.classList.remove('green', 'turqoise', 'blue', 'purple')
      node.classList.add(theme)
    }
    status.textContent = '샘플 데이터: ' + city + ' · 설정은 현재 실행 화면에서만 유지됩니다.'
    document.body.dataset.motionWeatherCity = city
  }
  const settings = (open) => {
    $('#settings').classList.toggle('show', open)
    $('#settings').inert = !open
    if (!open) $('#btn-right').focus({ preventScroll: true })
    $$('#settings ul li').forEach((node) => node.classList.toggle('slideAnimation', open))
    $('#btn-right').classList.toggle('open', open)
    $('#btn-right').setAttribute('aria-expanded', String(open))
  }
  const button = (node, label, handler) => {
    node.setAttribute('role', 'button')
    node.tabIndex = 0
    node.setAttribute('aria-label', label)
    node.addEventListener('click', handler)
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handler()
      }
    })
  }
  button($('#btn-right'), 'Open or close sample weather settings', () =>
    settings(!$('#settings').classList.contains('show')),
  )
  button($('#weather-menu-btn'), 'Show sample weather details', () => {
    $('#weather-menu').classList.toggle('show')
    $('#temp-div').classList.toggle('weather-menu-show')
  })
  const update = () => {
    const query = $('#search').value.trim(),
      match = Object.keys(samples).find((name) => name.toLowerCase() === query.toLowerCase())
    if (!match) {
      status.textContent = '지원하는 오프라인 샘플 도시를 입력하세요: London, Seoul, Tokyo, Paris.'
      $('#search').setAttribute('aria-invalid', 'true')
      return
    }
    city = match
    $('#search').removeAttribute('aria-invalid')
    render()
  }
  $('#update-button').addEventListener('click', update)
  $('#search').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      update()
    }
  })
  for (const checkbox of $$('#settings input[type=checkbox]'))
    checkbox.addEventListener('change', render)
  for (const node of $$('#settings .row span'))
    button(node, 'Choose ' + node.className + ' theme', () => {
      pendingTheme = node.classList[0]
      for (const n of $$('#settings .row span')) n.classList.toggle('current', n === node)
    })
  $('#save-button').addEventListener('click', () => {
    theme = pendingTheme
    render()
    settings(false)
  })
  const forecast = (page) => {
    forecastPage = Math.max(0, Math.min(2, page))
    $('.li_row').style.transform = 'translateX(' + -358 * forecastPage + 'px)'
    $$('#dotmenu span').forEach((n, i) => n.classList.toggle('currentday', i === forecastPage))
    document.body.dataset.motionWeatherForecastPage = String(forecastPage)
  }
  button($('.day_left'), 'Previous sample forecast days', () => forecast(forecastPage - 1))
  button($('.day_right'), 'Next sample forecast days', () => forecast(forecastPage + 1))
  $$('#dotmenu span').forEach((node, i) =>
    button(node, 'Show sample forecast page ' + (i + 1), () => forecast(i)),
  )
  $('#introscreen').classList.add('animfin')
  $('#search').value = city
  render()
  forecast(0)
}
export function responsiveWeatherOfflineRepairV1(original) {
  const tag = original.match(/<script id="rendered-js">[\s\S]*?<\/script>/)?.[0]
  if (!tag || !tag.includes('query.yahooapis.com') || !tag.includes('else$(document).ready'))
    throw Error('WEATHER_EXPECTED_DEAD_API_AND_DUPLICATED_SOURCE')
  const paths = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    cloud: '<path d="M5 18a4 4 0 0 1-1-8 6 6 0 0 1 11-3 5 5 0 0 1 4 11Z"/>',
    rain: '<path d="M4 13a4 4 0 0 1 1-8 6 6 0 0 1 10-1 4 4 0 0 1 4 9ZM7 17l-1 4m6-4-1 4m6-4-1 4"/>',
    wind: '<path d="M2 8h14a3 3 0 1 0-3-3M2 12h18M2 16h12a3 3 0 1 1-3 3"/>',
    drop: '<path d="M12 2C10 6 5 12 5 16a7 7 0 0 0 14 0c0-4-5-10-7-14Z"/>',
    temperature: '<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Z"/><path d="M12 8v10"/>',
    gauge: '<path d="M3 19a10 10 0 1 1 18 0Z"/><path d="m12 15 5-7"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 5v7l4 3"/>',
    pin: '<path d="M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="3"/>',
    gear: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/>',
    search: '<circle cx="10" cy="10" r="7"/><path d="m16 16 6 6"/>',
    check: '<path d="m3 12 6 6L21 4"/>',
    cross: '<path d="m5 5 14 14M5 19 19 5"/>',
    left: '<path d="m16 4-8 8 8 8"/>',
    right: '<path d="m8 4 8 8-8 8"/>',
    up: '<path d="m4 16 8-8 8 8"/>',
  }
  const icons = Object.fromEntries(
    Object.entries(paths).map(([name, path]) => [
      name,
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        path +
        '</svg>',
    ]),
  )
  const script = '(' + weatherOfflineController.toString() + ')(' + JSON.stringify(icons) + ');'
  return {
    patch: {
      file: '/index.html',
      before: tag,
      after: '<script data-motion-weather-offline="sample-v1">' + script + '</script>',
      expectedCount: 1,
    },
    baselineCss:
      '.fa>svg,.wi>svg{width:1em;height:1em;display:inline-block;vertical-align:middle}#motion-weather-status{margin:8px auto 16px;max-width:380px;padding:0 10px;font:12px/1.5 system-ui,sans-serif;color:#fff;text-align:center}#btn-right:focus-visible,#weather-menu-btn:focus-visible{outline:2px solid white;outline-offset:3px}',
  }
}
