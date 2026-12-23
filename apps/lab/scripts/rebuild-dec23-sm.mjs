const layout = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;font:14px system-ui,sans-serif}small{letter-spacing:.23em;font:13px monospace}button{cursor:pointer;border:0;font:600 14px system-ui;padding:12px 21px;border-radius:3em;background:var(--ink);color:var(--paper)}button[aria-pressed=true]{background:var(--accent);color:var(--paper)}`
const toggle = (action, restore, handler) => `const button=document.querySelector('button')
button.onclick=()=>{
 const active=button.getAttribute('aria-pressed')!=='true'
 button.setAttribute('aria-pressed',String(active))
 button.textContent=active?'${restore}':'${action}'
 ${handler}
}`
const expected = { selector: 'button[aria-pressed="true"]' }

// Each cell is one SMIL interval. The chart underneath is drawn from the same envelope.
function dots(slug, id, title, label, tones, envelopes) {
  const count = envelopes[0].length - 1
  const duration = count * 0.48
  const chart = envelopes
    .map((row, i) => {
      const points = [...row]
        .map((v, j) => [30 + (j * 300) / count, 157 + 26 * i - 16 * Number(v)].join(','))
        .join(' ')
      return `<circle cx="${88 + i * 92}" cy="69" r="33" fill="${tones[i]}"><animate attributeName="opacity" values="${[...row].map((v) => (v === '1' ? 1 : 0.12)).join(';')}" dur="${duration}s" repeatCount="indefinite"/></circle>
    <polyline points="${points}" stroke="${tones[i]}" stroke-width="4" stroke-linejoin="round" fill="none"/>`
    })
    .join('')
  return {
    slug,
    canonicalUrl: 'https://codepen.io/smashingmag/pen/' + id,
    title,
    section: 'loading',
    reason:
      'Smashing Magazine의 SMIL 타이밍 차트 글에서 세 점이 차례로 나타나는 순서와 ' +
      label +
      ' 조건을 확인했다. 같은 시간축에서 투명도와 파형을 비교한다.',
    html: `<main><small>OPACITY / 0${count} STEPS</small><h1>${label}</h1><svg viewBox="0 0 360 232" role="img" aria-label="세 점과 시간에 따른 밝기 변화">${chart}<path stroke="currentColor" stroke-width="1.4" d="M30 127v94"><animateTransform attributeName="transform" type="translate" values="0 0;300 0" dur="${duration}s" repeatCount="indefinite"/></path></svg><button>멈춰서 비교</button></main>`,
    css:
      layout +
      `body{--ink:#f6f8f3;--paper:#131e28;--accent:${tones[1]};background:var(--paper);color:var(--ink)}main{width:min(90vw,76vh,600px)}small{color:${tones[1]}}h1{font-size:clamp(18px,4vmin,32px);margin:10px 0 0}svg{display:block;width:100%;margin:2vh auto 4vh}`,
    js:
      "const svg=document.querySelector('svg')\n" +
      toggle(
        '멈춰서 비교',
        '계속 재생',
        'if(active)svg.pauseAnimations();else svg.unpauseAnimations();svg.dataset.paused=String(svg.animationsPaused())',
      ),
    expected: { selector: 'svg[data-paused=true] circle:nth-of-type(2)' },
  }
}

export const examples = [
  dots(
    'pen-01magvwen91ajte0dcn09dezzb',
    '01a016ec-0b1b-731e-bf44-2dd45b7c075f',
    '세 점이 차례로 채워지고 함께 사라지는 로더',
    '세 점 동시 소등',
    ['#7ed9fb', '#ffdd70', '#ef9ec9'],
    ['01110', '00110', '00010'],
  ),
  dots(
    'pen-01magvwfym48yvghj3zsykf77r',
    '01a016ef-1be0-7359-a8ce-1d45194ed50a',
    '마지막 점이 켜지면 처음부터 차례로 꺼지는 로더',
    '세 번째 점 이후 순차 소등',
    ['#d394fb', '#a9ee94', '#faa073'],
    ['0111000', '0011100', '0001110'],
  ),
  dots(
    'pen-01magvwh7vc76deer9mnwsx3y1',
    '01a016ef-f4d9-745b-a89f-2ff35d898589',
    '끝점이 서로 교차하며 밝기가 바뀌는 세 점 로더',
    '두 번째 점 이후 순차 소등',
    ['#63e5c6', '#f5ac98', '#a3afff'],
    ['011000', '001100', '000110'],
  ),
  {
    slug: 'pen-01magvwf72qazeb35nxwssxb83',
    canonicalUrl: 'https://codepen.io/editor/smashingmag/pen/01a15e92-157f-708d-a704-fa067114aaca',
    title: '활판 인쇄처럼 어긋난 글자가 호버하면 가지런히 정렬되는 효과',
    section: 'text',
    reason:
      'CSS random()의 활판 인쇄 글자 예제에 소개된 회전·위치·잉크 농도 변화를 글자별로 만들고 호버 또는 정렬 버튼으로 복원한다.',
    html: '<main><small>EDITION  027 / HAND PRINT</small><h1>PRINTS</h1><button>글자 정렬</button></main>',
    css:
      layout +
      `body{--ink:#362325;--accent:#b34526;--paper:#f7e8ce;color:var(--ink);background:var(--paper)}main{border-block:3px double;padding:5vmin 0;width:min(88vw,108vh)}h1{font:bold min(19vw,24vh)/1 Georgia,serif;letter-spacing:-.08em;margin:8vmin 0;padding-right:.08em}span{display:inline-block;transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:var(--alpha);transition:transform .36s cubic-bezier(.22,1.45,.51,1),opacity .3s}h1:hover span,main.aligned span{opacity:1;transform:none}span:nth-child(3n){color:var(--accent)}`,
    js:
      `const word=document.querySelector('h1')
const letters=[...word.textContent]
word.textContent=''
letters.forEach((letter,i)=>{
 const el=document.createElement('span')
 el.textContent=letter
 const sign=i%2?1:-1
 el.style.setProperty('--x',(Math.random()-.5)*.04+'em')
 el.style.setProperty('--y',sign*(.018+Math.random()*.023)+'em')
 el.style.setProperty('--r',sign*(1+Math.random()*2)+'deg')
 el.style.setProperty('--alpha',.81+Math.random()*.19)
 word.append(el)
})\n` + toggle('글자 정렬', '원래 배치', "word.parentElement.classList.toggle('aligned',active)"),
    expected: { selector: '.aligned h1 span:first-child' },
  },
  {
    slug: 'pen-01magvwgghsgkvcta0heq3fqc7',
    canonicalUrl: 'https://codepen.io/editor/smashingmag/pen/01a15e92-c117-729f-9844-ddf19fc1fc96',
    title: '글자마다 높이와 착지 압축이 달라지는 트램펄린 타이포그래피',
    section: 'text',
    reason:
      'Smashing Magazine에서 설명한 글자별 점프 높이, 주기와 착지 압축 비율을 다르게 적용하고 균일한 파동과 비교한다.',
    html: '<main><small>ELASTIC TYPE / 06</small><h1>SPRING</h1><button>균일한 파동</button></main>',
    css:
      layout +
      `body{--ink:#241a40;--paper:#d7d4ff;--accent:#5a329b;background:var(--paper);color:var(--ink)}h1{font:1000 min(18vw,19vh)/1 Arial,sans-serif;letter-spacing:-.05em;margin:28vmin 0 7vmin;border-bottom:.035em solid}span{display:inline-block;transform-origin:center bottom;animation:jump var(--period) ease-in-out var(--delay) infinite}span:nth-child(odd){color:var(--accent)}h1.regular span{--lift:-.95em!important;--press:.76!important;animation-duration:.95s}@keyframes jump{0%,100%{transform:scale(1.09,var(--press))}12%,88%{transform:scale(.94,1.08)}50%{transform:translateY(var(--lift))}}`,
    js:
      `const head=document.querySelector('h1')
head.replaceChildren(...[...head.textContent].map((letter,i)=>{
 const glyph=document.createElement('span')
 glyph.textContent=letter
 glyph.style.cssText='--period:'+(.7+Math.random()*.5)+'s;--delay:'+(-i*.15)+'s;--lift:-'+(.45+Math.random()*.85)+'em;--press:'+(.55+.32*Math.random())
 return glyph
}))\n` + toggle('균일한 파동', '자유롭게 뛰기', "head.classList.toggle('regular',active)"),
    expected: { selector: 'h1.regular span:first-child' },
  },
  {
    slug: 'pen-01magvwhsgev8rs9hq0a707pmg',
    canonicalUrl: 'https://codepen.io/editor/smashingmag/pen/01a15e95-fe50-76dc-943b-d75fcaf704e6',
    title: '흐릿한 단어에 초점을 맞추는 보케 타이포그래피',
    section: 'text',
    reason:
      'Smashing Magazine의 보케 글자 데모에서 단어마다 다른 흐림·크기·투명도를 적용하고 포인터와 키보드 포커스로 선명하게 만드는 동작을 확인했다.',
    html: '<main><small>FOCUS STUDY / 35 MM</small><section><button>Rain</button><button>Light</button><button>Dawn</button><button>Film</button><button>Night</button><button>Sky</button><button>Glass</button><button>Lens</button><button>Haze</button></section><p>단어를 눌러 초점 고정</p></main>',
    css:
      layout +
      `body{color:#d6e8fa;background:radial-gradient(circle at 24% 26%,#215054,transparent 42%),radial-gradient(circle at 76% 75%,#502642,transparent 45%),#091421}section{display:grid;grid-template-columns:repeat(3,1fr);width:min(94vw,116vh);gap:5vmin 0;margin:7vmin auto}button,button[aria-pressed=true]{font:italic min(7.4vw,9vh)/1.2 Georgia,serif;background:transparent;color:#fff;padding:.1em;filter:blur(var(--blur));opacity:var(--density);transform:scale(var(--size));transition:.32s}button:hover,button:focus,button[aria-pressed=true]{filter:none;opacity:1;color:#ffdf94;transform:scale(1.14)}p{color:#c1d6e7}`,
    js: `const words=document.querySelectorAll('button')
words.forEach((word,i)=>{
 word.style.setProperty('--blur',i===4?'0px':(2+Math.random()*4)+'px')
 word.style.setProperty('--density',i===4?1:.45+Math.random()*.44)
 word.style.setProperty('--size',.8+Math.random()*.28)
 word.onclick=()=>{
  const active=word.getAttribute('aria-pressed')!=='true'
  words.forEach(w=>w.setAttribute('aria-pressed',String(active&&w===word)))
  document.querySelector('p').textContent=active?'초점 고정 · '+word.textContent:'단어를 눌러 초점 고정'
 }
})`,
    expected,
  },
]
