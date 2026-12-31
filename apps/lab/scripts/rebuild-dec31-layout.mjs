const base = `
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#101f32;color:#f8f4e8;font:16px system-ui,sans-serif}
main{width:min(88vw,490px);text-align:center}section{display:grid;gap:8px}
i{font:600 16px monospace;background:#86e6d1;color:#163141;display:grid;place-items:center;border-radius:9px}
i:nth-child(even){background:#f9b3a3}
button{cursor:pointer;background:#ffdb88;color:#10283a;border:0;padding:11px 20px;font:600 15px system-ui;border-radius:28px;margin-top:24px}
button:focus-visible{outline:3px solid #faf8f0;outline-offset:4px}
output{display:block;font:14px monospace;margin-top:14px}
`
function demo(slug, id, title, reason, html, css, start, end, selector, init = '', update = '') {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/michellebarker/pen/' + id,
    title,
    section: 'card',
    reason: 'CSS In Real Life의 ' + reason,
    html: '<main>' + html + '<button aria-pressed="false">' + start + '</button></main>',
    css: base + css,
    js: `const stage=document.querySelector('main'),control=stage.querySelector('button')
${init}
control.onclick=()=>{
 const active=stage.classList.toggle('changed')
 control.setAttribute('aria-pressed',String(active))
 control.textContent=active?'${end}':'${start}'
 ${update}
}`,
    expected: { selector: 'main.changed ' + selector },
  }
}
const tiles = (n) => Array.from({ length: n }, (_, i) => '<i>0' + (i + 1) + '</i>').join('')
export const examples = [
  demo(
    'pen-01mb5hjphd1fgfymxwq1sjfvdd',
    'MMqLdK',
    '빈칸을 거슬러 채우는 그리드 자동 배치',
    '자동 배치 글에서 dense가 앞선 빈칸을 찾는 동작을 폭이 다른 번호 카드로 비교한다.',
    '<section>' + tiles(6) + '</section><output>grid-auto-flow: row</output>',
    `section{grid-template-columns:repeat(4,1fr);grid-auto-rows:62px;background:#28415a;padding:8px;border-radius:14px}
i:first-child,i:nth-child(2){grid-column:span 3}i:nth-child(3){grid-column:span 2}
.changed section{grid-auto-flow:row dense}`,
    '앞쪽 빈칸 채우기',
    '순서대로 채우기',
    'section i:last-child',
    '',
    "stage.querySelector('output').textContent=active?'grid-auto-flow: row dense':'grid-auto-flow: row'",
  ),
  demo(
    'pen-01mb5hjq2g4aexz85q3nw08q1z',
    'gJzxBW',
    '서브그리드로 두 카드의 제목과 가격 줄 맞추기',
    'Subgrid test가 소개한 부모 행 공유 방식을 서로 다른 길이의 상품 제목에 적용했다.',
    '<section><article><b>해안 산책</b><i>01</i><strong>12,000원</strong></article><article><b>자작나무 숲<br>오전 사진 수업</b><i>02</i><strong>24,000원</strong></article></section>',
    `body{background:#efe8d9;color:#163144}section{grid-template-columns:1fr 1fr;align-items:start}
article{display:grid;grid-row:span 3;gap:8px;padding:14px 8px;border-radius:15px;background:#fff;text-align:left;font-size:clamp(14px,3vw,18px)}
i{height:92px;background:linear-gradient(145deg,#a2e8ea 55%,#5bc3d2 55%)}
article+article i{background:linear-gradient(35deg,#7bc99e 38%,#cfe5a2 38%)}.changed article{grid-template-rows:subgrid;align-self:stretch}
button{background:#163144;color:white}`,
    '부모 행 공유하기',
    '개별 높이로 보기',
    'article:first-child strong',
  ),
  demo(
    'pen-01mb5hjqkn2tbwzftnftve81kx',
    'MdpBME',
    '앞 열이 최대 폭에 닿으면 나타나는 1fr 영역',
    'minmax() and fr 예제처럼 앞 세 열의 최대 폭을 채운 뒤 빈 마지막 열이 받는 공간을 측정한다.',
    '<section>' + tiles(3) + '<i></i></section><output></output>',
    `section{grid-template-columns:repeat(3,minmax(20px,76px)) 1fr;width:210px;max-width:100%;margin:auto;height:120px;gap:0;transition:width .32s}
i{border-radius:0}i:last-child{background:repeating-linear-gradient(45deg,#fbcd68 0 8px,#f4995b 8px 16px)}
.changed section{width:100%}`,
    '그리드 폭 늘리기',
    '그리드 폭 줄이기',
    'section i:last-child',
    `const last=stage.querySelector('i:last-child')
new ResizeObserver(()=>{stage.querySelector('output').textContent='1fr = '+last.offsetWidth+'px'}).observe(last)`,
  ),
  demo(
    'pen-01mb5hjr526dcyqfktyckxmrk2',
    'yrwjpb',
    '열 시작점을 지정하면 사라지는 암시적 트랙',
    'Grid placement example에서 두 항목의 행이 겹칠 때 열 시작선 지정 여부로 자동 생성 열이 달라지는 현상을 보여준다.',
    '<section><i>A</i><i>B</i></section><output></output>',
    `section{grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,60px);grid-auto-columns:1fr;gap:4px}
i:first-child{grid-area:1 / 1 / span 2 / span 4;align-items:start;padding-top:14px}
i:last-child{grid-row:2 / span 2;grid-column:span 4;opacity:.84;align-items:end;padding-bottom:14px}
.changed i:last-child{grid-column:1 / span 4}`,
    '두 번째 카드도 1열에서 시작',
    '두 번째 카드 자동 배치',
    'section i:last-child',
    `function measure(){
 const tracks=getComputedStyle(stage.querySelector('section')).gridTemplateColumns.split(' ')
 stage.querySelector('output').textContent='전체 '+tracks.length+'열 · 자동 생성 '+(tracks.length-4)+'열'
}
measure()`,
    'measure()',
  ),
  demo(
    'pen-01mb5hjrp7wa6v26w3r7qc50e2',
    'xeXgqy',
    '마지막 줄에 하나 남은 카드의 폭 비교',
    'Flexbox vs Grid 글에 나온 같은 3열 배치에서 남은 항목이 차지하는 폭을 비교한다.',
    '<h3>Flexbox</h3><section>' +
      tiles(6) +
      '</section><h3>Grid</h3><section>' +
      tiles(6) +
      '</section>',
    `body{background:#392341}h3{text-align:left;margin:8px 0;font:14px monospace}
section{grid-template-columns:repeat(3,1fr);margin-bottom:14px}
section:first-of-type{display:flex;flex-wrap:wrap}i{height:44px;flex:1 0 calc((100% - 16px) / 3);background:#fece90}
section+ h3+section i{background:#cab3fa}.changed i:nth-child(n+5){display:none}`,
    '카드 두 장 빼기',
    '카드 두 장 복원',
    'section:first-of-type i:nth-child(4)',
  ),
  demo(
    'pen-01mb5hjs7g1km0rrzkj9576951',
    'XBPMZZ',
    'CSS 변수로 사진과 소개문의 시작선 바꾸기',
    'CSS Grid components with variables and media queries의 사용자 지정 속성과 미디어 쿼리를 이용한 컴포넌트 배치를 구현했다.',
    '<section><div></div><article><b>어스름</b><p>산마루 산책<br>17:30</p></article></section>',
    `section{--image:1;--text:7;grid-template-columns:repeat(12,1fr);gap:0;align-items:center}
.changed section{--image:5;--text:1}
div{grid-column:var(--image) / span 8;grid-row:1;height:235px;background:radial-gradient(circle at 55% 30%,#ffe799 0 12%,transparent 12.5%),linear-gradient(145deg,transparent 58%,#195161 58%),linear-gradient(30deg,#4c8790 40%,transparent 40%),#ee9173;border-radius:12px}
article{grid-column:var(--text) / span 6;grid-row:1;padding:22px 8px;background:#fff6e6;color:#1f3746;z-index:1;border-radius:12px}
b{font-size:24px}p{margin-bottom:0;line-height:1.5}
@media(max-width:440px){section{--text:6}.changed section{--image:4}div{grid-column-end:span 9}article{grid-column-end:span 7}}`,
    '사진을 오른쪽으로',
    '사진을 왼쪽으로',
    'section article',
  ),
]
