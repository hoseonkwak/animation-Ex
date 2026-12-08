/* global document, setTimeout, clearTimeout */
// Independently authored SVG illustrations and native motion. Upstream Lottie/Rive files are not recovered.
export function renderEggSwitchV66() {
  const host = document.getElementById('animationWindow')
  host.innerHTML =
    '<svg class="local-egg-switch" viewBox="0 0 360 180" aria-hidden="true"><rect class="local-egg-track" x="96" y="42" width="168" height="96" rx="48"/><g class="eggGroup"><g class="local-white-body"><path d="M142 48C165 43 181 61 180 81C196 94 176 124 156 126C141 142 119 126 111 117C93 112 98 89 105 76C104 58 124 43 142 48Z" fill="#fffdf5"/><circle class="local-yolk" cx="142" cy="87" r="18" fill="#ffc83d"/><path d="M133 78Q139 72 147 77" fill="none" stroke="#fff0a4" stroke-width="4" stroke-linecap="round"/></g></g></svg>'
  const style = document.createElement('style')
  style.textContent =
    '#animationWindow{width:min(520px,calc(100% - 32px));height:auto;outline:none}#animationWindow:focus-visible{outline:3px solid #16454c;outline-offset:8px;border-radius:30px}.local-egg-switch{width:100%;height:auto;display:block}.local-egg-track{fill:#187e82;transition:fill .7s}.eggGroup{transform:translateX(0);transition:transform .75s cubic-bezier(.34,1.45,.45,1)}.local-egg-switch.is-on .eggGroup{transform:translateX(73px)}.local-egg-switch.is-on .local-egg-track{fill:#ffb652}.local-white-body{transform-box:fill-box;transform-origin:center;filter:drop-shadow(0 3px 3px #0003)}.local-egg-switch.is-flipping .local-white-body{animation:local-egg-flip .7s both}@keyframes local-egg-flip{0%{transform:scaleX(1) rotate(0)}45%{transform:scaleX(.08) rotate(-15deg)}65%{transform:scaleX(.6) rotate(8deg)}100%{transform:scaleX(1) rotate(0)}}.local-egg-note{position:fixed;bottom:20px;left:16px;width:calc(100% - 32px);margin:0;text-align:center;color:#16454c;font:13px/1.5 system-ui;pointer-events:none}'
  document.head.append(style)
  const svg = host.querySelector('svg')
  let on = false,
    timer
  host.setAttribute('role', 'button')
  host.setAttribute('tabindex', '0')
  host.setAttribute('aria-label', '계란 뒤집기 스위치')
  host.setAttribute('aria-pressed', 'false')
  const toggle = () => {
    on = !on
    host.setAttribute('aria-pressed', String(on))
    svg.classList.toggle('is-on', on)
    svg.classList.remove('is-flipping')
    svg.getBoundingClientRect()
    svg.classList.add('is-flipping')
    clearTimeout(timer)
    timer = setTimeout(() => svg.classList.remove('is-flipping'), 750)
  }
  host.addEventListener('click', toggle)
  host.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      toggle()
    }
  })
  const note = document.createElement('p')
  note.className = 'local-egg-note'
  note.textContent = '클릭하거나 Enter/Space로 계란을 뒤집어 보세요 · 새로 그린 SVG 재구성'
  document.body.append(note)
}
export function renderActionIconsV66() {
  const shapes = [
    {
      kind: 'comment',
      svg: '<path d="M5 4H19A2 2 0 0 1 21 6V15A2 2 0 0 1 19 17H10L5 21V17H5A2 2 0 0 1 3 15V6A2 2 0 0 1 5 4Z"/><circle class="local-dot" cx="8" cy="10" r="1"/><circle class="local-dot" cx="12" cy="10" r="1"/><circle class="local-dot" cx="16" cy="10" r="1"/>',
    },
    {
      kind: 'ask',
      svg: '<g class="local-spark"><path d="M12 3L14.7 9.3L21 12L14.7 14.7L12 21L9.3 14.7L3 12L9.3 9.3Z"/></g><path d="M20 2V6M18 4H22"/>',
    },
    {
      kind: 'delete',
      svg: '<g class="local-lid"><path d="M3 6H21M9 6V3H15V6"/></g><path d="M6 7L7 21H17L18 7M10 10V17M14 10V17"/>',
    },
    {
      kind: 'duplicate',
      svg: '<rect x="3" y="8" width="12" height="13" rx="2"/><rect class="local-copy" x="8" y="3" width="13" height="13" rx="2"/>',
    },
    {
      kind: 'link',
      svg: '<g class="local-chain"><path d="M9.5 14.5L14.5 9.5M7.5 16.5L5.5 18.5A4 4 0 0 1 0 13L5 8A4 4 0 0 1 11 8M12.5 7.5L14.5 5.5A4 4 0 0 1 20 11L15 16A4 4 0 0 1 9 16" transform="translate(2 0)"/></g>',
    },
  ]
  const wrapper = document.querySelector('.menu-wrapper'),
    search = wrapper.querySelector('.search-input'),
    items = [...wrapper.querySelectorAll('.menu-item')]
  const style = document.createElement('style')
  style.textContent =
    '.menu-wrapper{max-width:calc(100vw - 32px)}.menu-item[hidden]{display:none!important}.local-icon{width:22px!important;height:22px!important;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}.local-icon .local-dot{fill:currentColor;stroke:none}.local-icon g,.local-icon rect,.local-icon circle{transform-box:fill-box;transform-origin:center}.menu-btn:is(:hover,:focus-visible,.local-demo-active) .local-comment .local-dot{animation:local-comment-dot .7s infinite}.local-dot:nth-of-type(2){animation-delay:.1s!important}.local-dot:nth-of-type(3){animation-delay:.2s!important}.menu-btn:is(:hover,:focus-visible,.local-demo-active) .local-ask .local-spark{animation:local-spark-turn .9s infinite}.menu-btn:is(:hover,:focus-visible,.local-demo-active) .local-delete .local-lid{transform-origin:20% 100%;animation:local-delete-lid .8s infinite}.menu-btn:is(:hover,:focus-visible,.local-demo-active) .local-duplicate .local-copy{animation:local-copy-shift .8s infinite}.menu-btn:is(:hover,:focus-visible,.local-demo-active) .local-link .local-chain{animation:local-chain-shift .8s infinite}@keyframes local-comment-dot{50%{transform:translateY(-3px)}}@keyframes local-spark-turn{50%{transform:rotate(70deg) scale(.8)}}@keyframes local-delete-lid{50%{transform:translateY(-2px) rotate(-22deg)}}@keyframes local-copy-shift{50%{transform:translate(2px,-2px)}}@keyframes local-chain-shift{50%{transform:translateX(2px) rotate(-8deg)}}.local-action-note{position:fixed;bottom:18px;left:16px;width:calc(100% - 32px);margin:0;text-align:center;font:12px/1.5 system-ui;color:#5b626f}'
  document.head.append(style)
  const note = document.createElement('p')
  note.className = 'local-action-note'
  note.setAttribute('role', 'status')
  note.textContent =
    '직접 그린 SVG 아이콘 데모 · 삭제·AI 요청·복사 등의 실제 작업은 실행하지 않습니다.'
  document.body.append(note)
  items.forEach((item, i) => {
    const canvas = item.querySelector('canvas'),
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('class', 'icon local-icon local-' + shapes[i].kind)
    svg.setAttribute('data-kind', shapes[i].kind)
    svg.setAttribute('aria-hidden', 'true')
    svg.innerHTML = shapes[i].svg
    canvas.replaceWith(svg)
    const button = item.querySelector('button')
    button.type = 'button'
    button.addEventListener('click', () => {
      button.classList.add('local-demo-active')
      setTimeout(() => button.classList.remove('local-demo-active'), 900)
      note.textContent =
        item.querySelector('.menu-label').textContent + ' — 아이콘 동작만 확인하는 로컬 예제입니다.'
    })
  })
  const filter = () => {
    const query = search.value.trim().toLocaleLowerCase()
    let count = 0
    items.forEach((item) => {
      item.hidden = !item
        .querySelector('.menu-label')
        .textContent.toLocaleLowerCase()
        .includes(query)
      if (!item.hidden) count++
    })
    wrapper.style.setProperty('--menu-items-nr', String(count + 1))
    if (!count) note.textContent = '일치하는 액션이 없습니다.'
  }
  search.addEventListener('input', filter)
  wrapper.addEventListener('focusin', () => search.setAttribute('aria-expanded', 'true'))
  wrapper.addEventListener('focusout', () =>
    setTimeout(
      () => search.setAttribute('aria-expanded', String(wrapper.contains(document.activeElement))),
      0,
    ),
  )
  wrapper.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      document.activeElement.blur()
      search.setAttribute('aria-expanded', 'false')
    } else if (event.target === search && event.key === 'ArrowDown') {
      event.preventDefault()
      const visible = items.find((item) => !item.hidden)
      if (visible) visible.querySelector('button').focus()
    }
  })
  search.setAttribute('aria-expanded', 'false')
  filter()
}
