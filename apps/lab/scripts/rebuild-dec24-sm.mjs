// Each frame represents one stage of the sequence. The control lets readers
// step through events even when the running animation is too fast to compare.
function sequence(slug, id, title, order, tracks, palette, clip = false) {
  const duration = clip ? 6 : (tracks[0].length - 1) * 0.55
  const points = tracks
    .map((track, i) => {
      const x = 60 + i * 120
      const color = palette[i]
      const path = [...track]
        .map((v, j) =>
          [15 + (j * 330) / (track.length - 1), 159 + i * 25 - Number(v) * 17].join(','),
        )
        .join(' ')
      const times = [0, 1, 2, 3, 4, 5, 6].map((t) => t / 6).join(';')
      const mask = clip
        ? `<clipPath id="cut${i}"><rect x="${x - 46}" width="92" height="92"><animate attributeName="y" values="${[0, 1, 2, 3, 4, 5, 6].map((t) => (t <= i ? (i === 1 ? -72 : 112) : 20)).join(';')}" keyTimes="${times}" dur="6s" repeatCount="indefinite"/></rect></clipPath>`
        : ''
      const fade = clip
        ? `<animate attributeName="fill-opacity" values="${[0, 1, 2, 3, 4, 5, 6].map((t) => (t <= i + 1 ? 0 : 1)).join(';')}" dur="6s" repeatCount="indefinite"/>`
        : ''
      const values = [...track].map((v) => (v === '1' ? 1 : clip ? 0 : 0.12)).join(';')
      return `${mask}<circle cx="${x}" cy="66" r="42" stroke-width="4" fill="${color}" stroke="${color}" ${clip ? 'clip-path="url(#cut' + i + ')"' : ''}><animate attributeName="opacity" values="${values}" dur="${duration}s" repeatCount="indefinite"/>${fade}</circle>
      <polyline stroke="${color}" fill="none" stroke-width="3" points="${path}"/>`
    })
    .join('')
  return {
    slug,
    canonicalUrl: 'https://codepen.io/smashingmag/pen/' + id,
    title,
    section: 'loading',
    reason:
      'Smashing Magazine의 SMIL 타이밍 차트 글에서 확인한 순서를 독립적인 시간축으로 작성했다. ' +
      order,
    html: `<main><small>SMIL / TIMING LAB</small><h1>${order}</h1><svg viewBox="0 0 360 222" role="img" aria-label="세 점과 각각의 불투명도 그래프">${points}<path stroke="#fff" stroke-width="2" d="M15 127v91"><animateTransform attributeName="transform" type="translate" from="0 0" to="330 0" dur="${duration}s" repeatCount="indefinite"/></path></svg><footer><button>다음 단계</button><button disabled>이어 재생</button></footer><output>자동 반복</output></main>`,
    css: `*{box-sizing:border-box}body{margin:0;background:#121622;color:#f4f5fd;font:15px system-ui,sans-serif;display:grid;min-height:100vh;place-items:center;text-align:center}main{width:min(88vw,74vh,650px)}small{font:13px monospace;letter-spacing:.14em;color:${palette[0]}}h1{font-size:clamp(16px,4vmin,30px);margin:.45em 0 .65em}svg{display:block;width:100%}footer{display:flex;gap:10px;justify-content:center;margin:3vh 0 12px}button{border:none;border-radius:40px;cursor:pointer;padding:12px 17px;background:${palette[1]};color:#14172a;font:600 14px system-ui}button:disabled{opacity:.35}output{color:${palette[2]}}`,
    js: `const svg=document.querySelector('svg')
const [step,play]=document.querySelectorAll('button')
const statusText=document.querySelector('output')
let current=0
step.onclick=()=>{
  svg.pauseAnimations()
  current=current%${tracks[0].length - 1}+1
  svg.setCurrentTime((current-0.2)*${duration / (tracks[0].length - 1)})
  statusText.textContent=current+'단계 / ${tracks[0].length - 1}단계'
  play.disabled=!svg.animationsPaused()
  svg.dataset.step=String(current)
}
play.onclick=()=>{
  svg.unpauseAnimations()
  play.disabled=true
  statusText.textContent='자동 반복'
  delete svg.dataset.step
  current=0
}`,
    expected: { selector: 'svg[data-step="1"] + footer button:nth-child(2):enabled' },
  }
}

export const examples = [
  sequence(
    'pen-01makexjprscmb1qh9ejdmaesx',
    '01a016f1-07f8-732a-966d-c295618c60d7',
    '첫 점이 켜지는 즉시 다음 점으로 빛이 넘어가는 로더',
    '첫 점 점등 직후 소등',
    ['01000', '00100', '00010'],
    ['#63d6ed', '#fbcc7e', '#fd92a1'],
  ),
  sequence(
    'pen-01makexkmjfk6thcw3h9fgyxd2',
    '01a016f1-b6a5-7078-a73c-217459f53e20',
    '소등으로 시작해 다시 채워지는 세 점 로더',
    '먼저 꺼지고 다시 켜지기',
    ['1000111', '1100011', '1110001'],
    ['#9ec0ff', '#dbfd74', '#c5aaff'],
  ),
  sequence(
    'pen-01makexm11x1m3t8sp4qee282f',
    '01a016f2-5f78-70a2-a948-f030c147fbe3',
    '가운데 점부터 양쪽으로 번지는 로딩 신호',
    '가운데에서 양쪽으로',
    ['00100', '01110', '00100'],
    ['#f6a9c1', '#b2e8e0', '#efa972'],
  ),
  sequence(
    'pen-01makexmtfm1c8atzra8626q98',
    '01a016f8-73b0-707a-b21a-7aa07fb194b2',
    '위아래로 교차하는 클리핑과 함께 채워지는 세 점',
    '교차 클리핑과 동시 소등',
    ['1111100', '1111100', '1111100'],
    ['#ffb167', '#80dadb', '#fc8f95'],
    true,
  ),
]
