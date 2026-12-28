const base =
  '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif;background:#eeede7;color:#152832}main{width:min(90vw,560px)}button{display:block;margin:22px auto 0;border:none;padding:13px 21px;background:#152832;color:white;border-radius:28px;font:600 15px system-ui;cursor:pointer}button:focus-visible{outline:3px solid #f57339;outline-offset:4px}output{display:block;text-align:center;font:14px monospace;margin-top:16px}'

export const examples = [
  {
    slug: 'pen-01maxtn1476vzgm762p7aj10t3',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/RwMpBRO',
    title: '위아래를 유지하며 카드 좌우 안쪽 여백 늘리기',
    section: 'card',
    reason:
      'CSS In Real Life의 논리 속성 단축 표기 설명을 바탕으로 padding-inline만 바꾸고 각 축의 실제 여백을 측정한다.',
    html: '<main><article><section><small>ROOM 02 / PRINTS</small><h2>선과 여백</h2><div></div></section></article><output></output><button>좌우 여백 늘리기</button></main>',
    css:
      base +
      'article{background:repeating-linear-gradient(135deg,#fdd7ad 0 5px,#ffbc82 5px 7px);padding:1rem;border:1px solid #b84a1b}article.wide{padding-inline:min(16vw,6rem)}section{background:#fffaf4;padding:20px;border:1px dashed #b84a1b}small{font:12px monospace;letter-spacing:.1em}h2{margin:8px 0 16px}div{height:min(18vh,116px);background:radial-gradient(circle at 65% 50%,#f05735 0 34px,transparent 35px),repeating-linear-gradient(90deg,#19314d 0 7px,transparent 7px 12px)}',
    js: `const card=document.querySelector('article')
function measure(){
 const style=getComputedStyle(card)
 document.querySelector('output').textContent='위아래 '+style.paddingTop+' · 좌우 '+Math.round(parseFloat(style.paddingLeft))+'px'
}
new ResizeObserver(measure).observe(card)
document.querySelector('button').onclick=e=>{
 e.currentTarget.textContent=card.classList.toggle('wide')?'좌우 여백 줄이기':'좌우 여백 늘리기'
 measure()
}`,
    expected: { selector: 'article.wide section' },
  },
  {
    slug: 'pen-01maxtn1pftc0d1jnae3rcm6dk',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/RwMWYpb',
    title: '가장 낮은 열부터 빈틈을 채우는 메이슨리 그리드',
    section: 'gallery',
    reason:
      'CSS In Real Life의 높이가 다른 카드가 위로 올라가 빈 공간을 채우는 설명에 따라 실험적 CSS 대신 열별 높이를 계산해 배치를 비교한다.',
    html: '<main><section aria-label="번호 타일"></section><button>빈 공간 채우기</button></main>',
    css:
      base +
      'body{background:#191829}section{position:relative;height:min(56vh,390px)}div{position:absolute;padding:10px;width:calc((100% - 16px)/3);border-radius:10px;font:bold 20px monospace;transition:left .32s,top .32s;background:radial-gradient(circle at 98% 110%,#fff5 0 28%,transparent 29%),var(--tile)}button{color:#191829;background:#fff}',
    js: `const grid=document.querySelector('section')
const heights=[16,7,11,8,15,6,10,5,13]
const tiles=heights.map((size,i)=>{
 const tile=document.createElement('div')
 tile.textContent=String(i+1).padStart(2,'0')
 tile.style.setProperty('--tile',['#d4b9ff','#fb956e','#abedba','#f7d673'][i%4])
 grid.append(tile)
 return tile
})
function arrange(){
 const step=(grid.clientHeight-16)/44
 const columns=[0,0,0]
 tiles.forEach((tile,i)=>{
   const compact=grid.classList.contains('compact')
   const column=compact?columns.indexOf(Math.min(...columns)):i%3
   const top=compact?columns[column]:[0,16*step+8,31*step+16][Math.floor(i/3)]
   tile.style.left=column*(grid.clientWidth+8)/3+'px'
   tile.style.top=top+'px'
   tile.style.height=heights[i]*step+'px'
   columns[column]=top+heights[i]*step+8
 })
}
arrange()
new ResizeObserver(arrange).observe(grid)
document.querySelector('button').onclick=e=>{
 e.currentTarget.textContent=grid.classList.toggle('compact')?'행 맞추기':'빈 공간 채우기'
 arrange()
}`,
    expected: { selector: 'section.compact div:last-child' },
  },
  {
    slug: 'pen-01maxtn2dg7dpd3cm8a7d8b3cs',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/gOepPJG',
    title: '중앙 본문 안에서 풍경만 페이지 전체 폭으로 펼치기',
    section: 'image',
    reason:
      'CSS In Real Life의 중앙 래퍼를 벗어나는 페이지 구성 글에 따라 제목과 문단 폭을 고정하고 그림의 그리드 열만 확장한다.',
    html: '<main><article><small>ISLAND JOURNAL　 08</small><h2>바다의 저녁</h2><figure aria-label="저녁 바다와 섬"></figure><p>섬 너머로 해가 저물고 파도가 밀려온다.</p></article><button>그림만 넓히기</button></main>',
    css:
      base +
      'main{width:min(100vw,850px)}article{display:grid;grid-template-columns:1fr min(65%,390px) 1fr}article>*{grid-column:2}small{font:12px monospace;letter-spacing:.1em}h2{margin:7px 0 16px}figure{height:min(28vh,210px);margin:0;background:linear-gradient(165deg,transparent 65%,#123644 65.5%),linear-gradient(19deg,#116070 0 29%,transparent 29.5%),linear-gradient(transparent 61%,#72b9c0 61%),radial-gradient(circle at 62% 51%,#fff6c6 0 35px,transparent 36px),linear-gradient(#bc7893,#ffb583 60%)}figure.bleed{grid-column:1/-1}p{line-height:1.6;margin:14px 0 0;word-break:keep-all}',
    js: `document.querySelector('button').onclick=e=>{
 const wide=document.querySelector('figure').classList.toggle('bleed')
 e.currentTarget.textContent=wide?'본문 폭으로 맞추기':'그림만 넓히기'
}`,
    expected: { selector: 'article figure.bleed' },
  },
  {
    slug: 'pen-01maxtn2zav6mt0va8de7amwxq',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/qBxRXmg',
    title: 'clamp 안에서 계산하는 가변 활자 크기',
    section: 'text',
    reason:
      'CSS In Real Life의 calc 중첩 없이 CSS 변수로 clamp 중간값을 계산하는 예를 바탕으로 뷰포트 비중과 실제 글자 크기를 비교한다.',
    html: '<main><section><small>TYPE SPECIMEN / 14</small><h1>파도<br>Waves</h1><code></code></section><output></output><button>화면 너비 비중 늘리기</button></main>',
    css:
      base +
      'section{background:#302481;color:#ede8ff;padding:24px;border-radius:10px;--fluid:2vw}section.large{--fluid:10vw}small{font:13px monospace}h1{font-size:clamp(1.5rem,1rem + var(--fluid),5rem);line-height:1.06;letter-spacing:-.06em;color:#c5fb91;margin:24px 0;transition:font-size .28s}code{font:13px monospace}',
    js: `const sheet=document.querySelector('section')
const title=sheet.querySelector('h1')
function update(){
 const width=getComputedStyle(sheet).getPropertyValue('--fluid')
 sheet.querySelector('code').textContent='clamp(1.5rem, 1rem + '+width+', 5rem)'
 document.querySelector('output').textContent='실제 크기 '+parseFloat(getComputedStyle(title).fontSize).toFixed(1)+'px'
}
new ResizeObserver(update).observe(title)
document.querySelector('button').onclick=e=>{
 e.currentTarget.textContent=sheet.classList.toggle('large')?'화면 너비 비중 줄이기':'화면 너비 비중 늘리기'
 update()
}`,
    expected: { selector: 'section.large h1' },
  },
  {
    slug: 'pen-01maxtn3hbphw65gevvpnxcvv0',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/GRyVyZq',
    title: 'aspect-ratio 지원 여부에 따른 카드 높이 비교',
    section: 'card',
    reason:
      'CSS In Real Life의 3대 2 청록색 박스와 속성이 무시된 경우를 비교하는 설명을 바탕으로 비율 규칙을 켜고 끄며 콘텐츠 높이로의 변화를 측정한다.',
    html: '<main><section><small>FRAME / 03</small><strong>3 : 2</strong></section><output></output><button>미지원 상태 보기</button></main>',
    css:
      base +
      'main{width:min(84vw,56vh,450px)}section{padding:20px;display:grid;align-content:space-between;gap:10px;aspect-ratio:3/2;background:repeating-radial-gradient(circle at right bottom,#ffffff40 0 1px,transparent 2px 16px),#53d7c8;border:2px solid #16454b}section.auto{aspect-ratio:auto}strong{font-size:clamp(22px,5vw,40px)}small{font:bold 13px monospace}',
    js: `const frame=document.querySelector('section')
new ResizeObserver(()=>{
 document.querySelector('output').textContent=frame.offsetWidth+' × '+frame.offsetHeight+' px'
}).observe(frame)
document.querySelector('button').onclick=e=>{
 const auto=frame.classList.toggle('auto')
 frame.querySelector('strong').textContent=auto?'내용에 맞춤':'3 : 2'
 e.currentTarget.textContent=auto?'비율 적용하기':'미지원 상태 보기'
}`,
    expected: { selector: 'section.auto strong' },
  },
]
