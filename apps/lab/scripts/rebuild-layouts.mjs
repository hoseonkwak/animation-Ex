// CSS-Tricks 기사에 소개된 레이아웃 동작을 단일 문서로 새로 구현한 예제들.
const sources = {
  '01a1e510-9e60': [
    'pen-01m9fs32gwpbmgca7z5tqg41j4',
    'https://codepen.io/editor/anon/pen/01a1e510-9e60-761c-8567-5ab0247b9d0f',
    'SOURCE_NOT_FOUND',
  ],
  '01a1e517-b8b8': [
    'pen-01m9fs32ymmq3r581zcp2fjhqw',
    'https://codepen.io/editor/anon/pen/01a1e517-b8b8-77ac-ac32-693f6d6eb708',
    'SOURCE_NOT_FOUND',
  ],
  '01a1e560-5545': [
    'pen-01m9fs33ch2vvx3y52fs74aqaa',
    'https://codepen.io/editor/anon/pen/01a1e560-5545-70ec-897d-a3b1a7dd74e9',
    'SOURCE_NOT_FOUND',
  ],
  '01a1e563-e4ec': [
    'pen-01m9fs33sxgat21sa1f38ewbmj',
    'https://codepen.io/editor/anon/pen/01a1e563-e4ec-70b2-b455-02943302a304',
    'SOURCE_NOT_FOUND',
  ],
  '01a1e588-346b': [
    'pen-01m9fs346fcm5kcm56d6yrv5p4',
    'https://codepen.io/editor/anon/pen/01a1e588-346b-751d-817d-6dacc91d263d',
    'SOURCE_NOT_FOUND',
  ],
  '01a2750e-d113': [
    'pen-01m9xnndf8bfnnrsrzcnz8sb7e',
    'https://codepen.io/editor/anon/pen/01a2750e-d113-700e-8997-a73c2edb8c1d',
    'NESTED_DOCUMENT_NOT_SUPPORTED',
  ],
  '01a2750f-1f1a': [
    'pen-01m9xnndxsj8h56v7ms3e6ahk0',
    'https://codepen.io/editor/anon/pen/01a2750f-1f1a-70fe-b262-3477948adaf8',
    'NESTED_DOCUMENT_NOT_SUPPORTED',
  ],
  '01a2750f-8dbb': [
    'pen-01m9xnnec1662wn4m7w9qz3w4x',
    'https://codepen.io/editor/anon/pen/01a2750f-8dbb-762e-b924-295a5cdb9244',
    'NESTED_DOCUMENT_NOT_SUPPORTED',
  ],
  '01a2750f-e230': [
    'pen-01m9xnnetnxnm6py6j0crdsw4s',
    'https://codepen.io/editor/anon/pen/01a2750f-e230-7298-863c-71ebddd62639',
    'NESTED_DOCUMENT_NOT_SUPPORTED',
  ],
  '01a27510-21a5': [
    'pen-01m9xnnf942y7ed33t0tp699jv',
    'https://codepen.io/editor/anon/pen/01a27510-21a5-77a1-875f-7d8a59fae9aa',
    'NESTED_DOCUMENT_NOT_SUPPORTED',
  ],
  '01a27510-6b06': [
    'pen-01m9xnnfq93jnq55vt1raq8f02',
    'https://codepen.io/editor/anon/pen/01a27510-6b06-7378-b9c7-dcf72e090eb3',
    'NESTED_DOCUMENT_NOT_SUPPORTED',
  ],
  '01a27510-f5dc': [
    'pen-01m9xnng5tg9vvekpdmdatwb5r',
    'https://codepen.io/editor/anon/pen/01a27510-f5dc-715c-8037-5908010be5d1',
    'NESTED_DOCUMENT_NOT_SUPPORTED',
  ],
}

// https://css-tricks.com/css-style-queries-as-conditional-modifiers/
const common = `
*{box-sizing:border-box}
body{margin:0;min-height:100svh;display:grid;place-items:center;background:#f4f2eb;color:#163937;font:15px/1.55 system-ui,sans-serif;word-break:keep-all}
main{width:min(780px,92vw);padding-block:24px;min-width:0}
button{border:0;cursor:pointer;font:inherit;font-weight:650;border-radius:32px;padding:11px 19px;color:white;background:#16534f}
button:hover{background:#127a70}
button:focus-visible{outline:3px solid #e37749;outline-offset:3px}
header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:20px}
small{font-size:11px;letter-spacing:.18em;font-weight:750}
h1,h2,p{margin:0}
h1{font-size:clamp(22px,4.2vw,34px);line-height:1.18;letter-spacing:-.045em}
p{color:#506562}
section{min-width:0}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important;scroll-behavior:auto!important}}
`
const cards = [
  '한낮의 사구',
  '파도가 남긴 선',
  '겨울 산책',
  '숲의 단면',
  '호수의 저녁',
  '푸른 언덕',
].map(
  (name, i) =>
    `<article style="--h:${[18, 180, 224, 130, 294, 200][i]}"><div class="art"></div><div><small>VOL. 0${i + 1}</small><h2>${name}</h2></div></article>`,
)
const journal = `
article{border-radius:16px;background:white;overflow:hidden;min-width:0;box-shadow:0 3px 2px #16393709}
.art{height:clamp(86px,18vw,170px);background:radial-gradient(circle at 68% 26%,#fff4c7 0 8%,transparent 8.5%),radial-gradient(ellipse 100% 68% at 14% 110%,hsl(var(--h) 34% 25%) 99%,transparent),radial-gradient(ellipse 90% 70% at 86% 104%,hsl(var(--h) 48% 43%) 99%,transparent),linear-gradient(155deg,hsl(var(--h) 60% 73%),#ffe8c5);transition:height .5s}
article>div+div{padding:13px}
article h2{font-size:clamp(14px,2vw,20px);letter-spacing:-.04em}
.rail{display:grid;grid-auto-flow:column;grid-auto-columns:min(200px,78%);gap:12px;overflow:auto;scroll-snap-type:x mandatory;padding-bottom:10px}
.rail article{scroll-snap-align:start}
`
function build(key, title, section, label, action, content, css, js) {
  const [slug, canonicalUrl, reason] = sources[key]
  return {
    slug,
    canonicalUrl,
    title,
    reason,
    section,
    html: `<main><header><div><small>${label}</small><h1>${title}</h1></div><button type="button">${action}</button></header>${content}</main>`,
    css: common + css,
    js: `const panel = document.querySelector('main')
const control = panel.querySelector('button')
${js}`,
  }
}
function toggle(initial, active) {
  return `control.addEventListener('click', () => {
  const on = panel.classList.toggle('active')
  control.textContent = on ? '${active}' : '${initial}'
})`
}
export const examples = [
  build(
    '01a1e510-9e60',
    '사이드바 카드 밀도 전환',
    'card',
    'FIELD JOURNAL',
    '간결하게 보기',
    `<div class="layout">${cards[0]}<section>${cards.slice(1, 3).join('')}</section></div>`,
    journal +
      `
.layout{display:grid;grid-template-columns:1.4fr 1fr;gap:14px}
.layout>article .art{height:clamp(190px,36vw,330px)}
section{display:grid;gap:12px;align-content:start;--density:roomy}
section .art{height:92px}
.active section{--density:tight}
@container style(--density:tight){
 article{display:grid;grid-template-columns:32% auto;align-items:center}
 article .art{height:100%;min-height:72px}
}
@media(max-width:580px){.layout{grid-template-columns:1fr}.layout>article .art{height:118px}}
`,
    toggle('간결하게 보기', '넓게 보기'),
  ),
  build(
    '01a1e517-b8b8',
    '카드 수에 따라 바뀌는 가로 그리드',
    'gallery',
    'PHOTO INDEX',
    '카드 3장 추가',
    `<section><div class="rail">${cards.slice(0, 3).join('')}</div></section><p>카드가 많아지면 옆으로 스크롤하세요.</p>`,
    journal +
      `
section{container-type:inline-size}
@container (min-width:300px){.rail:not(:has(article:nth-child(5))){grid-auto-columns:1fr}}
.rail article:nth-child(n+4){animation:appear .42s both}
@keyframes appear{from{transform:translateY(30px);opacity:0}}
`,
    `const rail = panel.querySelector('.rail')
control.onclick = () => {
 const expand = rail.children.length === 3
 if (expand) rail.insertAdjacentHTML('beforeend', ${JSON.stringify(cards.slice(3).join(''))})
 else while (rail.children.length > 3) rail.lastElementChild.remove()
 control.textContent = expand ? '3장만 보기' : '카드 3장 추가'
 rail.scrollTo({left:expand ? rail.scrollWidth : 0,behavior:'smooth'})
}`,
  ),
  build(
    '01a1e560-5545',
    '추천 기사가 넘어가는 분할 히어로',
    'hero',
    'TRAVEL NOTES',
    '다음 기사',
    `<section><div><small>ISSUE 06</small><strong>느린 여행의<br>기록</strong><p>여섯 장면으로 만나는 계절</p></div><div class="rail">${cards.join('')}</div></section>`,
    journal +
      `
section{display:grid;align-items:center;grid-template-columns:42% 58%;padding:clamp(16px,4vw,38px);border-radius:22px;background:#143d3a;color:#fff}
strong{display:block;font:750 clamp(26px,5vw,52px)/1.1 system-ui;letter-spacing:-.07em;margin:10px 0}
p{color:#b3d8cb;padding-right:8px}
.rail{color:#163937;grid-auto-columns:82%;scrollbar-width:none}
@media(max-width:540px){section{grid-template-columns:1fr;gap:22px}}
`,
    `const rail = panel.querySelector('.rail')
control.onclick = () => {
 const end = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1
 const step = rail.firstElementChild.offsetWidth + 12
 rail.scrollTo({left:end ? 0 : rail.scrollLeft + step, behavior:'smooth'})
}`,
  ),
  build(
    '01a1e563-e4ec',
    '가로 목록을 세로 칼럼으로 전환',
    'gallery',
    'LAYOUT STUDY',
    '세로로 정렬',
    `<section><div class="rail">${cards.slice(0, 4).join('')}</div></section>`,
    journal +
      `
section{--axis:horizontal}
.active section{--axis:vertical}
@container style(--axis:vertical){
 .rail{grid-auto-flow:row;grid-auto-columns:100%;scroll-snap-type:none}
 article{display:grid;grid-template-columns:36% 1fr;align-items:center;animation:arrive .4s}
 article .art{height:86px}
}
@keyframes arrive{from{transform:translateX(-32px);opacity:.3}}
`,
    toggle('세로로 정렬', '가로로 정렬'),
  ),
  build(
    '01a1e588-346b',
    '높이 제한이 있는 추천 글 목록',
    'navigation',
    'READING LIST',
    '목록 펼치기',
    `<section><div class="rail">${cards.join('')}</div></section>`,
    journal +
      `
section{--list-size:compact}
.active section{--list-size:open}
.rail{grid-auto-flow:row;grid-auto-columns:100%;scroll-snap-type:y mandatory;max-height:280px;transition:max-height .55s}
@container style(--list-size:open){.rail{max-height:660px}}
article{display:flex;align-items:center;min-height:88px}
.art{width:32%;height:88px}
`,
    toggle('목록 펼치기', '높이 제한하기'),
  ),

  // https://css-tricks.com/almanac/properties/f/frame-sizing/
  // 외부 문서를 로드하지 않고 단일 DOM에서 치수와 클리핑의 차이를 시각화한다.
  build(
    '01a2750e-d113',
    '콘텐츠 너비에 맞추는 프레임',
    'card',
    'FRAME LAB · 01',
    '내용에 맞추기',
    `<section><div class="frame"><div class="pass"><small>BOARDING PASS</small><strong>서울 → 부산</strong><span>08 : 20\u3000\u3000창가 14A</span></div></div></section><p>점선이 카드의 실제 너비까지 확장됩니다.</p>`,
    frameStyle() +
      `
.frame{width:148px;max-width:100%;transition:width .6s}
.pass{width:max-content;background:#174c55;color:white;padding:20px;border-radius:14px}
strong{font-size:clamp(23px,5vw,34px);display:block;margin:10px 0;letter-spacing:.03em}
span{color:#b7e8d5}
`,
    `const box = panel.querySelector('.frame')
control.onclick = () => {
 const fit = panel.classList.toggle('active')
 box.style.width = fit ? box.firstElementChild.offsetWidth + 4 + 'px' : '148px'
 control.textContent = fit ? '고정 너비로' : '내용에 맞추기'
}`,
  ),
  build(
    '01a2750f-1f1a',
    '바깥 여백이 잘리는 경계 실험',
    'card',
    'FRAME LAB · 02',
    '여백 키우기',
    `<section><div class="frame"><div class="stamp">N° 04<br><b>SPRING</b></div></div></section><p>위와 왼쪽 여백만 포함한 크기를 모의합니다. 아래와 오른쪽을 비교하세요.</p>`,
    frameStyle() +
      `
.frame{--edge:10px;max-width:100%}
.active .frame{--edge:42px}
.stamp{padding:24px;background:#ffe5bb;border-radius:12px;color:#8f3b22;text-align:center;letter-spacing:.12em;margin:var(--edge) 0 0 var(--edge);transition:margin .55s}
b{font-size:24px}
`,
    toggle('여백 키우기', '여백 줄이기'),
  ),
  build(
    '01a2750f-8dbb',
    '안쪽 여백으로 맞춘 라벨 테두리',
    'card',
    'FRAME LAB · 03',
    '안쪽 여백 적용',
    `<section><div class="frame"><div class="label"><i></i>연두빛 정원</div></div></section><p>전체 둘레의 여백이 상자 안에 들어오도록 조정합니다.</p>`,
    frameStyle() +
      `
.frame{padding:26px 0 0 26px;transition:padding .55s}
.active .frame{padding:26px}
.label{display:flex;align-items:center;gap:14px;padding:20px;background:#d6ea94;color:#204b25;border-radius:40px;font-size:20px;font-weight:bold}
i{height:30px;width:30px;background:#4d8738;border-radius:0 80% 0 80%}
`,
    toggle('안쪽 여백 적용', '두 면만 적용'),
  ),
  build(
    '01a2750f-e230',
    '프레임 너비에 잘린 여백 더하기',
    'dashboard',
    'FRAME LAB · 04',
    '너비 보정',
    `<section><div class="frame"><div class="bar">72%</div></div></section><p>오른쪽에 빠진 32px을 바깥 상자 너비에 더합니다.</p>`,
    frameStyle() +
      `
.frame{--measure:min(46vw,230px);width:calc(var(--measure) + 36px);transition:width .5s}
.active .frame{width:calc(var(--measure) + 68px)}
.bar{margin:32px;width:var(--measure);padding:20px;border-radius:8px;background:linear-gradient(90deg,#356eae 72%,#c0d6f5 72%);color:white;font-size:26px;font-weight:700}
`,
    toggle('너비 보정', '보정 취소'),
  ),
  build(
    '01a27510-21a5',
    '입력란에 따라 늘어나는 신청 폼',
    'form',
    'FRAME LAB · 05',
    '참가자 추가',
    `<section><div class="frame"><label>대표자<input placeholder="이름"></label><div class="group"><div><label>동반 참가자<input placeholder="이름"></label><label>요청 사항<input placeholder="선택 입력"></label></div></div></div></section><p>폭은 그대로 두고 필요한 높이만 늘립니다.</p>`,
    frameStyle() +
      `
.frame{width:min(100%,380px);padding:20px;background:white}
label{display:grid;gap:6px;font-size:14px;font-weight:650}
input{min-width:0;width:100%;font:inherit;background:#f0f6f3;padding:12px;border:1px solid #bfd5ca;border-radius:8px}
.group{display:grid;grid-template-rows:0fr;transition:grid-template-rows .45s}
.group>div{overflow:hidden}
.group label{padding-top:12px}
.active .group{grid-template-rows:1fr}
`,
    `const fields = panel.querySelector('.group')
fields.inert = true
control.onclick = () => {
 const open = panel.classList.toggle('active')
 fields.inert = !open
 control.setAttribute('aria-expanded',String(open))
 control.textContent = open ? '참가자 삭제' : '참가자 추가'
}`,
  ),
  build(
    '01a27510-6b06',
    '최소 크기를 유지하는 액자',
    'image',
    'FRAME LAB · 06',
    '그림 확대',
    `<section><div class="frame"><div class="print"></div></div></section><p>공간이 충분하면 액자는 300 × 150px보다 작아지지 않습니다.</p>`,
    frameStyle() +
      `
.frame{min-width:min(100%,300px);min-height:150px;display:grid;place-items:center}
.print{width:112px;height:82px;border-radius:9px;background:radial-gradient(circle at 60% 33%,#ffe9ab 0 11%,transparent 11.4%),radial-gradient(ellipse at 0% 110%,#25534c 0 46%,transparent 46.4%),linear-gradient(165deg,#d98073,#f2bc8a 60%,#467b81 60%);transition:width .6s,height .6s}
.active .print{width:min(72vw,420px);height:240px}
`,
    toggle('그림 확대', '그림 축소'),
  ),
  build(
    '01a27510-f5dc',
    '내용 변경 후 높이 다시 측정하기',
    'dashboard',
    'FRAME LAB · 07',
    '새 일정 추가',
    `<section><div class="frame"><div class="agenda"><b>오늘의 일정</b><div>10:00\u3000설계 회의</div><div>12:30\u3000점심 산책</div><div hidden>16:00\u3000시안 발표</div></div></div></section><p aria-live="polite">현재 일정 2개에 맞춘 높이입니다.</p>`,
    frameStyle() +
      `
.frame{width:min(100%,340px);transition:height .5s}
.agenda{padding:16px;background:white}
.agenda div{background:#e8f1ee;margin-top:9px;padding:12px;border-radius:8px}
.agenda div:last-child{background:#ffdda8}
`,
    `const box = panel.querySelector('.frame')
const extra = panel.querySelector('.agenda div:last-child')
const note = panel.querySelector('p')
function measure(){
 box.style.height = box.firstElementChild.offsetHeight + 4 + 'px'
}
measure()
let stage = 0
control.onclick = () => {
 stage = (stage+1)%3
 extra.hidden = stage===0
 if(stage!==1)measure()
 control.textContent = ['새 일정 추가','높이 다시 측정','처음으로'][stage]
 note.textContent = ['현재 일정 2개에 맞춘 높이입니다.','세 번째 일정이 잘려 있습니다. 높이를 다시 측정해 보세요.','세 번째 일정까지 모두 표시됩니다.'][stage]
}
window.addEventListener('resize',()=>{if(stage!==1)measure()})`,
  ),
]
function frameStyle() {
  return `
section{min-height:300px;padding:16px;display:grid;place-items:center;background:radial-gradient(#99b4aa 1px,transparent 1px) 0 0/15px 15px,#e0eae4;border-radius:20px;grid-template-columns:minmax(0,1fr)}
.frame{overflow:hidden;max-width:100%;border:2px dashed #28635b;border-radius:15px;background:#ffffffc7}
p{margin-top:14px;font-size:14px}
`
}
