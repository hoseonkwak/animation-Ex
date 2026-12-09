/*
MIT License

Copyright (c) 2026 Kwak Motion Lab

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
// Native DOM port of the acquired 20-card circular-position contract.
// Angular runtime/compiler, Faker and original random stock assets are not included.
;(() => {
  const root = document.querySelector('app')
  root.replaceChildren()
  root.classList.add('native-card-app')
  const windowElement = document.createElement('div')
  windowElement.className = 'native-card-window'
  const track = document.createElement('ul')
  track.className = 'card-track'
  windowElement.append(track)
  root.append(windowElement)
  const heroes = [
    'https://picsum.photos/420/320?image=0',
    'https://picsum.photos/420/320?image=1',
    'https://picsum.photos/420/320?image=2',
    'https://picsum.photos/420/320?image=3',
    'https://picsum.photos/420/320?image=4',
    'https://picsum.photos/420/320?image=5',
  ]
  const avatars = [
    'https://samples.invalid/v75/avatar-0.svg',
    'https://samples.invalid/v75/avatar-1.svg',
    'https://samples.invalid/v75/avatar-2.svg',
    'https://samples.invalid/v75/avatar-3.svg',
  ]
  const themes = ['Nature', 'Travel', 'Fashion', 'Animals', 'Business', 'Art']
  const count = 20
  const cards = []
  let selected = 0
  for (let i = 0; i < count; i++) {
    const item = document.createElement('li')
    item.className = 'card'
    item.dataset.index = String(i)
    const hero = document.createElement('img')
    hero.className = 'card__hero'
    hero.src = heroes[i % heroes.length]
    hero.alt = themes[i % themes.length] + ' sample'
    const mark = document.createElement('div')
    mark.className = 'card__content-mark'
    const content = document.createElement('article')
    content.className = 'card__content'
    const title = document.createElement('h1')
    title.className = 'card__title'
    title.textContent = themes[i % themes.length] + ' Field ' + String(i + 1).padStart(2, '0')
    const author = document.createElement('h2')
    author.className = 'card__author'
    author.textContent = 'Sample Designer ' + String(i + 1).padStart(2, '0')
    content.append(title, author)
    mark.append(content)
    const avatar = document.createElement('img')
    avatar.className = 'card__avatar'
    avatar.src = avatars[i % avatars.length]
    avatar.alt = 'Independently drawn sample person'
    item.append(hero, mark, avatar)
    track.append(item)
    cards.push(item)
  }
  const update = () => {
    root.dataset.active = String(selected)
    cards.forEach((card, i) => {
      let offset = i - selected
      if (selected >= count - 3 && i <= 3) offset = i + count - selected
      else if (selected <= 3 && i >= count - 3) offset = i - count - selected
      card.dataset.pos = String(offset)
      card.dataset.gone = String(offset < 0)
      card.dataset.coming = String(offset > 0)
      card.setAttribute('aria-hidden', String(offset !== 0))
    })
  }
  const controls = document.createElement('div')
  controls.className = 'card-actions'
  for (const [direction, label, path] of [
    [-1, '이전 카드', 'M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18Z'],
    [1, '다음 카드', 'M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18Z'],
  ]) {
    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute('aria-label', label)
    button.dataset.direction = String(direction)
    button.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="white" d="' + path + '"/></svg>'
    button.addEventListener('click', () => {
      selected = (selected + direction + count) % count
      update()
    })
    controls.append(button)
  }
  root.append(controls)
  root.tabIndex = 0
  root.setAttribute('aria-label', '20개 카드 원형 전환 예제')
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      selected = (selected + (e.key === 'ArrowLeft' ? -1 : 1) + count) % count
      update()
    }
  })
  update()
})()
