const base =
  '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:15px system-ui,sans-serif}main{width:min(88vw,620px)}button{font:inherit;color:inherit;cursor:pointer;border:0}button:focus-visible{outline:3px solid #eb9358;outline-offset:4px}small{font:700 12px monospace;letter-spacing:.16em}'

export const examples = [
  {
    slug: 'pen-01map27nwy4159rh20m5kc69sh',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/oNPNYmL',
    title: '색 구간을 조절해 비교하는 기온 줄무늬',
    section: 'dashboard',
    reason:
      '기온의 임계값 개수를 바꾸면 장기간의 색상 대비가 어떻게 달라지는지 비교하는 CSS In Real Life의 설명에 따라 가상 관측값으로 구간 수를 전환한다.',
    html: '<main><small>CLIMATE / SIMULATION</small><h1>기온 편차</h1><section aria-label="연도별 모의 기온"></section><footer><span>1920</span><span>2020</span></footer><nav><button>구간 줄이기</button><output>색상 8구간</output></nav></main>',
    css:
      base +
      'body{background:#fcf8ed;color:#243343}h1{font-size:clamp(26px,5vw,42px);margin:.3em 0 .7em}section{display:flex;height:min(33vh,220px)}i{flex:1;transition:background-color .3s}footer,nav{display:flex;justify-content:space-between;align-items:center;margin-top:12px}nav{margin-top:25px}button{background:#243343;color:#fff;padding:12px 19px;border-radius:6px}',
    js: `const panel=document.querySelector('section'), control=document.querySelector('button')
const palette=['#114473','#366eac','#73a1c9','#bfdaed','#f9d7b5','#ee9870','#d34e3f','#992642']
for(let n=0;n<=100;n++)panel.append(document.createElement('i'))
function draw(bins){
 panel.dataset.bins=bins
 ;[...panel.children].forEach((bar,n)=>{
   const value=(n-50)*.012+.27*Math.cos(n*3)+.19*Math.sin(n*1.4)
   const group=Math.floor((value+1.1)*bins/2.2)
   bar.style.backgroundColor=palette[Math.round(group*7/(bins-1))]
 })
 document.querySelector('output').textContent='색상 '+bins+'구간'
 control.textContent=bins===8?'구간 줄이기':'구간 늘리기'
}
control.onclick=()=>draw(panel.dataset.bins==='8'?2:8)
draw(8)`,
    expected: { selector: 'section[data-bins="2"] i:nth-child(50)' },
  },
  {
    slug: 'pen-01map27pe5yysmjfd45tfv9rf9',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/LYoVLVr',
    title: '닫을 때만 서서히 사라지는 앵커 팝오버',
    section: 'modal',
    reason:
      '원문의 첫 전환 실험처럼 팝오버가 즉시 나타나고 닫을 때는 display와 overlay 전환을 미뤄 불투명도가 먼저 낮아지게 한다.',
    html: '<main><small>POST / 07</small><h1>보관함</h1><button popovertarget="memo">메모 닫기</button><aside popover id="memo"><strong>기록 완료</strong><br>오늘의 장면을 보관했어요.</aside></main>',
    css:
      base +
      'body{background:#242238;color:#fff}main{text-align:center}button{anchor-name:--trigger;background:#d4f6ba;color:#19312d;padding:14px 24px;border-radius:40px}aside{position:fixed;position-anchor:--trigger;inset:auto;top:calc(anchor(bottom) + 14px);left:anchor(center);transform:translateX(-50%);margin:0;width:min(82vw,256px);padding:23px;border:none;border-radius:14px;text-align:center;line-height:1.8;background:#faf4e8;opacity:0;transition:opacity .34s,display .34s allow-discrete,overlay .34s allow-discrete}aside:popover-open{opacity:1}strong{font-size:1.2em}',
    js: `const panel=document.querySelector('aside'), button=document.querySelector('button')
panel.ontoggle=()=>{
 const open=panel.matches(':popover-open')
 button.textContent=open?'메모 닫기':'메모 열기'
 button.setAttribute('aria-expanded',String(open))
}
panel.showPopover()`,
    expected: { selector: 'main:not(:has(:popover-open)) button[aria-expanded=false]' },
  },
  {
    slug: 'pen-01map27q46pxetvvxnhhh23hg4',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/vYpdEgQ',
    title: '선택한 칸의 행과 열이 동시에 커지는 포스터 그리드',
    section: 'gallery',
    reason:
      'CSS In Real Life에서 설명한 격자 항목 호버에 따라 부모의 행·열을 함께 늘리고 이웃 항목의 라벨을 숨긴다. 터치 선택도 지원한다.',
    html: '<main><button><span>SOLE</span></button><button><span>LUNA</span></button><button><span>MARE</span></button><button><span>ARIA</span></button></main>',
    css:
      base +
      `body{background:#fff4da}main{width:min(87vw,74vh,520px);aspect-ratio:1;display:grid;gap:9px;grid-template:1fr 1fr / 1fr 1fr;transition:grid-template-columns .45s,grid-template-rows .45s}
button{background:radial-gradient(circle,#ffd363 28%,#ff772d 28%);border-radius:6px;min-width:0;min-height:0;overflow:hidden;padding:0}
button:nth-child(2){background:radial-gradient(circle at 64% 35%,#2b2f55 31%,transparent 31%),radial-gradient(circle,#a7affd 38%,#2b2f55 38%)}
button:nth-child(3){background:repeating-linear-gradient(27deg,#179390 0 21px,#48bdad 21px 42px)}
button:nth-child(4){background:repeating-radial-gradient(circle,#e397c1 0 18px,#f3b9cc 18px 36px)}
span{font:800 clamp(14px,4vw,32px) Georgia;letter-spacing:.12em;color:white;text-shadow:0 1px 5px #0006;transition:opacity .25s}
main:has(button:nth-child(-n+2):is(:hover,[aria-pressed=true])){grid-template-rows:2fr 1fr}
main:has(button:nth-child(n+3):is(:hover,[aria-pressed=true])){grid-template-rows:1fr 2fr}
main:has(button:nth-child(odd):is(:hover,[aria-pressed=true])){grid-template-columns:2fr 1fr}
main:has(button:nth-child(even):is(:hover,[aria-pressed=true])){grid-template-columns:1fr 2fr}
main:has(button:is(:hover,[aria-pressed=true])) button:not(:hover,[aria-pressed=true]) span{opacity:0}`,
    js: `const tiles=document.querySelectorAll('button')
for(const tile of tiles){
 tile.setAttribute('aria-pressed','false')
 tile.onpointerenter=(e)=>{if(e.pointerType==='mouse')for(const t of tiles)if(t!==tile)t.setAttribute('aria-pressed','false')}
 tile.onclick=()=>{
  const pick=tile.getAttribute('aria-pressed')==='false'
  for(const t of tiles)t.setAttribute('aria-pressed',String(t===tile&&pick))
 }
}`,
    expected: {
      selector: 'main:has(button:first-child[aria-pressed=true]) button:last-child span',
    },
  },
  {
    slug: 'pen-01map27qn9j01t8ttwnay37r68',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/oNeGYEz',
    title: '스크린 리더에 재생 상태를 알리는 모션 스위치',
    section: 'button',
    reason:
      '원문에서 설명한 고정된 접근성 이름, switch 역할과 aria-checked 속성을 적용한다. 전환하면 장면의 속도선도 같은 시점에 정지하거나 이어서 움직인다.',
    html: '<main><small>TRACK / 04</small><section aria-hidden="true"><i></i><i></i><i></i></section><button role="switch" aria-checked="true">모션 재생 <span aria-hidden="true">켜짐</span></button></main>',
    css:
      base +
      `body{background:#161b25;color:#f2f5ec}main{width:min(80vw,430px)}section{margin:35px 0;display:grid;gap:16px;overflow:hidden;border-radius:9px}i{height:34px;background:repeating-linear-gradient(110deg,#c5fc77 0 42px,transparent 42px 90px);animation:slide 1.6s linear infinite;animation-play-state:var(--play,running)}i:nth-child(2){filter:hue-rotate(87deg);animation-duration:2s}i:last-child{filter:hue-rotate(170deg);animation-duration:1.1s}@keyframes slide{to{background-position:95.776px 0}}
button{display:flex;gap:20px;align-items:center;width:100%;padding:18px;border-radius:12px;background:#252d3e}button:after{content:"";width:54px;height:30px;border-radius:18px;background:radial-gradient(circle at 39px center,#161b25 10px,transparent 11px),#c5fc77}span{margin-left:auto}button[aria-checked=false]:after{background:radial-gradient(circle at 15px center,white 10px,transparent 11px),#555e70}main:has([aria-checked=false]) section{--play:paused;filter:grayscale(1)}`,
    js: `const control=document.querySelector('button')
control.onclick=()=>{
 const active=control.getAttribute('aria-checked')==='false'
 control.setAttribute('aria-checked',String(active))
 control.querySelector('span').textContent=active?'켜짐':'꺼짐'
}`,
    expected: { selector: 'main:has([role=switch][aria-checked=false]) section i:first-child' },
  },
]
