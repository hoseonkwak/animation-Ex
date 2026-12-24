const base =
  '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:15px system-ui,sans-serif}button{cursor:pointer;font:inherit;color:inherit;border:0}button:focus-visible{outline:3px solid #cf60fb;outline-offset:3px}small{letter-spacing:.17em;font-weight:700}'

export const examples = [
  {
    slug: 'pen-01makexk6ce5g2j6fg1q1pm2cb',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/YzjMMNp',
    title: '계절마다 고정된 색으로 기온 곡선 강조하기',
    section: 'dashboard',
    reason:
      'CSS In Real Life가 설명한 계절별 이산 색상 대응을 네 개의 기온 선에 적용하고, 범례에서 계절을 고르면 해당 선만 강조하는 상호작용을 덧붙였다.',
    html: '<main><small>WEATHER / 24H</small><h1>계절별 기온</h1><svg viewBox="0 0 340 170" role="img" aria-label="계절별 기온 예시"></svg><nav aria-label="강조할 계절"></nav></main>',
    css:
      base +
      'body{background:#10151f;color:#fafbff}main{width:min(92vw,560px);padding:4%;background:#1b2637;border-radius:22px}h1{margin:10px 0 20px}small{color:#a2b4cf}svg{display:block;width:100%;background:repeating-linear-gradient(transparent 0 33px,#ffffff17 33px 34px)}polyline{fill:none;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;transition:opacity .3s,stroke-width .3s}svg:has(.focus) polyline:not(.focus){opacity:.14}.focus{stroke-width:7}nav{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:16px}button{border-radius:20px;background:#10151f;padding:10px 2px}button:before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--color);margin-right:6px}button[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--color)}',
    js: `const colors=new Map([['봄','#4ee2b2'],['여름','#ff7ba7'],['가을','#ffae49'],['겨울','#76adff']])
const chart=document.querySelector('svg')
const legend=document.querySelector('nav')
const samples={여름:[23,21,24,29,32,31,26,24],겨울:[-3,-6,-4,1,5,4,0,-3],가을:[14,12,13,18,23,21,17,15],봄:[9,6,11,17,16,14,12,10]}
for(const [season,color] of colors){
 const line=document.createElementNS(chart.namespaceURI,'polyline')
 line.setAttribute('stroke',color)
 line.setAttribute('points',samples[season].map((t,i)=>(9+i*46)+','+(139-t*3.8)).join(' '))
 chart.append(line)
 const button=document.createElement('button')
 button.textContent=season
 button.style.setProperty('--color',color)
 button.setAttribute('aria-pressed','false')
 button.onclick=()=>{
  const active=!line.classList.contains('focus')
  for(const l of chart.children)l.classList.toggle('focus',active&&l===line)
  for(const b of legend.children)b.setAttribute('aria-pressed',String(active&&b===button))
 }
 legend.append(button)
}`,
    expected: { selector: 'svg polyline.focus:first-child' },
  },
  {
    slug: 'pen-01makexkh3gy99xwyp05h7kjkd',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/qBGEVov',
    title: '메뉴 항목에 붙어 열리는 두 단계 팝오버',
    section: 'navigation',
    reason:
      'CSS In Real Life의 중첩 내비게이션 기법을 브라우저의 popover와 CSS 앵커로 구성했다. 첫 메뉴에서 하위 항목을 선택하면 두 번째 메뉴가 같은 기준선에서 펼쳐진다.',
    html: '<main><small>STUDIO INDEX</small><nav><button popovertarget="works">프로젝트 ＋</button><span>소개</span><span>연락처</span></nav><div popover id="works"><button popovertarget="identity">브랜딩 ＋</button><p>아트 디렉션</p><p>출판물</p></div><div popover id="identity"><p>시각 체계</p><p>심볼 디자인</p><p>패키지</p></div></main>',
    css:
      base +
      'body{background:#ece8e2;color:#26201e}main{width:min(92vw,490px);min-height:min(61vh,300px)}small{display:block;margin:0 0 20px 12px}nav{display:flex;align-items:center;justify-content:space-between;background:white;border-radius:18px;padding:10px 20px 10px 10px;box-shadow:0 8px 40px #46331e13}button{background:#273f39;color:white;padding:14px;border-radius:10px;font-weight:700}nav button{anchor-name:--projects}#works button{anchor-name:--sub}main:has(#works:popover-open) nav button,#works button:hover{background:#e5ff6f;color:#192a22}[popover]{position:fixed;inset:auto;margin:0;padding:8px;width:min(42vw,166px);border:none;border-radius:14px;color:inherit;box-shadow:0 12px 34px #46331e21}[popover]:popover-open{animation:show .24s ease-out}#works{position-anchor:--projects;top:calc(anchor(bottom) + 18px);left:anchor(left)}#works button{width:100%;text-align:left}#identity{position-anchor:--sub;top:anchor(top);left:calc(anchor(right) + 16px);background:#273f39;color:white}p{margin:0;padding:12px 10px}@keyframes show{from{opacity:0;transform:translateY(-9px)}}',
    js: '',
    expected: { selector: '#works:popover-open button[popovertarget="identity"]' },
  },
  {
    slug: 'pen-01makexkz8ff8h3y776vs83vxr',
    canonicalUrl: 'https://codepen.io/oliviale/pen/LvKdRP',
    title: '기내 화면에서 선택한 메뉴가 넓어지는 그리드',
    section: 'navigation',
    reason:
      'CSS In Real Life에서 소개한 기내 화면의 확장 메뉴 막대를 세 칸으로 다시 만들었다. 선택에 따라 트랙 너비와 콘텐츠 설명이 함께 바뀐다.',
    html: '<main><header>FLIGHT MODE <small>12 A</small></header><h1>구름 위의 시간</h1><output>여행 경로</output><nav><button aria-pressed="false" data-name="영화 목록"><b>▶</b><span>영화</span></button><button aria-pressed="true" data-name="여행 경로"><b>✈</b><span>항로</span></button><button aria-pressed="false" data-name="도착지 정보"><b>◎</b><span>여행지</span></button></nav></main>',
    css:
      base +
      'body{background:#0c1930;color:white}main{width:min(92vw,610px);padding:clamp(19px,4vw,42px);border-radius:26px;background:radial-gradient(ellipse 70% 55% at 80% 104%,#fac7a5,transparent),linear-gradient(135deg,#506ab4,#bd7879)}header{display:flex;justify-content:space-between;font-size:12px;letter-spacing:.17em}h1{margin:clamp(26px,9vh,90px) 0 4px}nav{display:grid;grid-template-columns:1fr 3fr 1fr;transition:grid-template-columns .38s ease;gap:8px;margin-top:30px}nav:has(:first-child[aria-pressed=true]){grid-template-columns:3fr 1fr 1fr}nav:has(:last-child[aria-pressed=true]){grid-template-columns:1fr 1fr 3fr}button{min-width:0;position:relative;background:#15203982;padding:0;border-radius:15px;height:105px;overflow:hidden;transition:background .33s,color .33s}button[aria-pressed=true]{background:#fff6ee;color:#222642}b{display:block;font-size:25px;transition:transform .33s}span{position:absolute;left:0;right:0;bottom:19px;opacity:0;white-space:nowrap;transition:opacity .2s}button[aria-pressed=true] b{transform:translateY(-13px)}button[aria-pressed=true] span{opacity:1;transition-delay:.14s}',
    js: `const buttons=document.querySelectorAll('button')
for(const button of buttons){
 button.onclick=()=>{
  for(const item of buttons)item.setAttribute('aria-pressed',String(item===button))
  document.querySelector('output').textContent=button.dataset.name
 }
}`,
    expected: { selector: 'nav button:first-child[aria-pressed=true] span' },
  },
  {
    slug: 'pen-01makexmdbwzttsdxr61f89899',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/rNzmLGv',
    title: '버튼 하나로 연속 파동 멈추고 이어 재생하기',
    section: 'button',
    reason:
      '기본 토글 설명에 따라 JS가 준비될 때 버튼을 표시하고 CSS 사용자 속성으로 파동 전체의 재생 상태를 제어한다. 기기 설정과 저장 기능은 사용하지 않는다.',
    html: '<main><small>WAVE CONTROL</small><section aria-hidden="true"></section><button hidden>파동 멈추기</button></main>',
    css:
      base +
      'body{background:#ffefca;color:#3e211d;text-align:center}section{display:flex;align-items:center;gap:clamp(3px,1vw,9px);height:min(46vh,220px)}i{width:clamp(7px,2.6vw,18px);height:72%;background:#e75735;border-radius:25px;animation:wave 1.45s ease-in-out infinite alternate;animation-delay:calc(var(--i)*-.14s);animation-play-state:var(--state,running);transition:background .3s}main.still i{background:#197064}button{padding:15px 27px;border-radius:40px;background:#3e211d;color:white;font-weight:700}@keyframes wave{from{transform:scaleY(.15)}to{transform:scaleY(1)}}',
    js: `const main=document.querySelector('main')
const button=document.querySelector('button')
for(let i=0;i<19;i++){
 const bar=document.createElement('i')
 bar.style.setProperty('--i',i)
 main.querySelector('section').append(bar)
}
button.onclick=()=>{
 const still=main.classList.toggle('still')
 main.style.setProperty('--state',still?'paused':'running')
 button.textContent=still?'이어서 재생':'파동 멈추기'
}
button.hidden=false`,
    expected: { selector: 'main.still section i:nth-child(10)' },
  },
]
