import hold from '../server/reviewedQualityHold.json' with { type: 'json' }

// D090 항목과 공개 글에서 확인되는 동작만 사용한다. 제목이 불명확한 항목은 보류한다.
export const examples = []
const theme = `*{box-sizing:border-box}body{margin:0;min-height:100dvh;background:#101329;color:#fbfaff;display:grid;place-content:center;gap:6vmin;font:500 clamp(15px,3vmin,24px)/1.35 system-ui,sans-serif;text-align:center}main{position:relative;width:min(84vw,650px);display:grid;place-items:center;min-height:40vmin}button{font:inherit;justify-self:center;background:#c5f788;color:#182028;padding:.7em 1.4em;border:0;border-radius:2em;cursor:pointer}button:focus-visible{outline:3px solid #ffa982;outline-offset:5px}i,b,span{display:block}i{font-style:normal}`
function demo(id, title, section, label, html, css, code = '', reason = title) {
  const { slug, canonicalUrl } = hold.items[id]
  const js = `const stage=document.querySelector('main'),control=document.querySelector('button');let step=0;control.onclick=()=>{step++;stage.classList.toggle('active');stage.dataset.step=String(step);${code}}`
  examples.push({
    slug,
    canonicalUrl,
    title,
    section,
    reason,
    html: '<main>' + html + '</main><button>' + label + '</button>',
    css: theme + css,
    js,
    expected: { selector: 'main.active[data-step="1"]' },
  })
}
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
demo(
  1,
  '검색어의 현재 일치 위치 강조하기',
  'text',
  '다음 일치 항목',
  '<article>Little <mark>stars</mark> at dawn,<br>silver <mark>stars</mark> in the rain,<br>and <mark>stars</mark> in your eyes.</article>',
  `article{text-align:left;font:6vmin/1.6 Georgia}mark{background:#3b445d;color:white;border-radius:.2em}mark:first-child,mark.on{background:#ffd36b;color:#111}main[data-step] mark:not(.on){background:#3b445d;color:white}`,
  `stage.querySelectorAll('mark').forEach((el,i)=>el.classList.toggle('on',i===step%3))`,
  '브라우저 검색 결과 강조를 mark 순환으로 재구성',
)
demo(
  2,
  '색이 겹치는 가상의 산맥과 수평선',
  'background',
  '일몰 전환',
  '<div>' + times(4, (i) => '<i style="--n:' + i + '"></i>') + '</div>',
  `div{width:100%;height:49vmin;background:linear-gradient(#92b4ff,#ffc1a2);overflow:hidden;position:relative;border-radius:1.4em;transition:filter 1s}div:before{content:"";position:absolute;width:16vmin;aspect-ratio:1;top:10%;left:52%;border-radius:50%;background:#fff6da;transition:transform 1s}i{position:absolute;inset:calc(23% + var(--n)*12%) -10% 0;clip-path:polygon(0 20%,18% 55%,37% 9%,50% 45%,70% 1%,100% 53%,100% 100%,0 100%);background:hsl(235 43% calc(62% - var(--n)*12%));transform:translateX(calc(var(--n)*-3%));transition:translate 1s}.active div{filter:hue-rotate(38deg)}.active div:before{transform:translateY(18vmin)}.active i{translate:calc(3% * var(--n)) 0}`,
)
demo(
  3,
  '탄성 곡선이 펼쳐지는 메시지 서랍',
  'navigation',
  '대화 목록 열기·닫기',
  '<article><p>✦ &nbsp; Inbox</p><p>Jun · 2</p><p>Mira · 1</p><p>Hana · 4</p><svg viewBox="0 0 40 200" preserveAspectRatio="none"><path d="M0 0 Q70 100 0 200Z"/></svg></article>',
  `main{overflow:hidden;border-radius:1em;background:linear-gradient(140deg,#6258ba,#27275d);height:55vmin}article{position:absolute;inset:0 35% 0 0;background:#c4e8ff;color:#152d51;text-align:left;padding:0 4vmin;transform:translateX(-87%);transition:transform .65s cubic-bezier(.3,1.45,.4,1)}svg{position:absolute;top:0;left:99%;width:18%;height:100%;fill:#c4e8ff;transform-origin:left;transition:scale .65s}.active article{transform:none}.active svg{scale:.35 1}`,
)
demo(
  4,
  '하나의 도형에서 바뀌는 세 가지 윤곽',
  'graphics',
  '윤곽 바꾸기',
  '<i></i>',
  `i{width:40vmin;height:40vmin;background:linear-gradient(125deg,#ffe578,#ff718f);transition:clip-path .55s,rotate .55s;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}`,
  `stage.firstChild.style.clipPath='polygon('+['50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%','50% 0,75% 50%,100% 100%,50% 100%,0 100%,25% 50%','50% 32%,100% 0,100% 100%,50% 68%,0 100%,0 0'][step%3]+')'`,
)
demo(
  5,
  '높이가 다른 체크박스 모아 선택하기',
  'form',
  '전체 선택·해제',
  times(
    9,
    (i) =>
      '<label style="height:' +
      (10 + ((i * 5) % 12)) +
      'vmin"><input type="checkbox"> ' +
      (i + 1) +
      '</label>',
  ),
  `main{display:block;columns:3;column-gap:2vmin}label{display:flex;justify-content:center;align-items:center;gap:.4em;background:#313664;border-radius:1em;break-inside:avoid;margin-bottom:2vmin;transition:background .3s}label:has(:checked){background:#426951}input{accent-color:#c5f788;width:1.3em;height:1.3em}`,
  `stage.querySelectorAll('input').forEach(x=>x.checked=!!(step%2))`,
)
demo(
  6,
  '해와 달이 교차하는 테마 스위치',
  'button',
  '낮과 밤 전환',
  '<i></i>',
  `body{transition:background .5s}body:has(.active){background:#edecdc}main{border-radius:32vmin;min-height:0;width:65vmin;height:31vmin;background:#36396a;transition:background .5s}i{width:24vmin;height:24vmin;border-radius:100%;box-shadow:inset -7vmin -3vmin #fff5cf;translate:-17vmin;transition:all .6s}.active{background:#98d9f9}.active i{translate:17vmin;box-shadow:inset -25vmin -3vmin #ffca56}`,
)
demo(
  9,
  '별자리 선을 따라가는 관측 지도',
  'graphics',
  '별자리 연결',
  '<svg viewBox="0 0 300 180"><polyline points="21,40 80,100 140,39 205,125 244,87 270,125"/>' +
    [
      [21, 40],
      [80, 100],
      [140, 39],
      [205, 125],
      [244, 87],
      [270, 125],
    ]
      .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="4"/>')
      .join('') +
    '</svg>',
  `svg{width:100%;fill:#ffe8bd;filter:drop-shadow(0 0 6px #fdba71)}polyline{fill:none;stroke:#99ddff;stroke-width:2;stroke-dasharray:600;stroke-dashoffset:600;transition:stroke-dashoffset 1s}.active polyline{stroke-dashoffset:0}`,
)
demo(
  10,
  '무작위 막대 높이와 색의 변화',
  'graphics',
  '분포 다시 뽑기',
  times(11, (i) => '<i style="height:' + (12 + ((i * 7) % 32)) + 'vmin"></i>'),
  `main{display:flex;align-items:flex-end;height:55vmin;gap:2%}i{flex:1;background:#ffb985;border-radius:1em 1em 0 0;transition:all .4s}`,
  `for(const el of stage.children){el.style.height=10+Math.random()*43+'vmin';el.style.background='hsl('+Math.floor(Math.random()*360)+' 72% 72%)'}`,
  '무작위 값의 효과를 브라우저 호환 JS로 재구성',
)
demo(
  11,
  '무작위로 기울어지는 카드 묶음',
  'card',
  '카드 섞기',
  times(3, (i) => '<i style="--i:' + i + '">Nº 0' + (1 + i) + '</i>'),
  `i{grid-area:1/1;width:31vmin;aspect-ratio:.74;border-radius:1em;padding:3vmin;text-align:left;color:#241b41;background:hsl(calc(35 + var(--i)*68) 72% 75%);box-shadow:0 1vmin 3vmin #15153d55;rotate:calc((var(--i) - 1)*17deg);transform-origin:50% 90%;transition:rotate .5s}`,
  `for(const el of stage.children)el.style.rotate=(Math.random()-.5)*64+'deg'`,
)
demo(
  12,
  '캡슐 뽑기 기계의 낙하 동작',
  'graphics',
  '캡슐 뽑기',
  '<div>' + times(8, (i) => '<i style="--i:' + i + '"></i>') + '</div><b></b>',
  `main{height:62vmin}div{position:absolute;top:0;width:39vmin;height:39vmin;border:1vmin solid #fff9;border-radius:50%;background:#9694ff33;box-shadow:0 10vmin #ec6386;transition:rotate .5s}i,b{width:11vmin;height:11vmin;border-radius:50%;background:linear-gradient(#ffd955 50%,#fbf0ee 50%);position:absolute;inset:13vmin;transform:rotate(calc(var(--i)*45deg)) translateY(13vmin);filter:hue-rotate(calc(var(--i)*60deg))}b{inset:auto;top:25%;opacity:0;transition:top .5s,opacity .15s}.active b{top:82%;opacity:1}.active div{rotate:45deg}`,
)
demo(
  13,
  '그림자로 표현한 달의 위상 변화',
  'graphics',
  '위상 바꾸기',
  '<i></i>',
  `i{width:43vmin;height:43vmin;border-radius:50%;background:radial-gradient(circle at 30% 28%,#fff4d1,#bbb4b8);box-shadow:inset 0 0 #101329,0 0 9vmin #e5dcdf44;transition:box-shadow .8s}.active i{box-shadow:inset 29vmin 2vmin #101329,0 0 4vmin #e5dcdf20}`,
)

demo(
  14,
  '줄 길이에 맞춰 좁아지는 텍스트 상자',
  'text',
  '문장 길이 변경',
  '<article>Small<br>moments.</article>',
  `article{text-align:left;font:bold 8vmin Georgia;border:2px dashed #f69;padding:.3em;transition:letter-spacing .4s}.active article{letter-spacing:.05em}`,
  `stage.firstChild.innerHTML=step%2?'Unexpected<br>moments.':'Small<br>moments.'`,
  '줄마다 가장 긴 텍스트에 맞게 너비가 갱신되는 원리',
)
const art = times(5, (i) => '<i style="--n:' + i + '">0' + (i + 1) + '</i>')
const tile = `main{display:flex;gap:1vmin;justify-content:center;perspective:900px;overflow:hidden;height:56vmin}i{font:italic 5vmin Georgia;padding:1vmin;text-align:left;border-radius:1.5vmin;background:radial-gradient(circle at 66% 37%,#ffefa5 0 12%,transparent 12.5%),linear-gradient(154deg,transparent 56%,#142a49 57%),linear-gradient(30deg,#655ba8 38%,#ffafa3 39%);filter:hue-rotate(calc(var(--n)*44deg));width:18%;height:33vmin;transition:all .6s}`
demo(
  16,
  '항목 수에 따라 너비가 바뀌는 캐러셀',
  'slider',
  '항목 수 전환',
  art,
  tile +
    `.active i:nth-last-child(-n+2){width:0;opacity:0;padding:0}.active i:nth-child(-n+3){width:30%;height:44vmin}`,
)
demo(
  17,
  '선택한 풍경을 넓히는 아코디언 갤러리',
  'gallery',
  '다음 풍경',
  art,
  tile + `i{flex:1}i.open,main:not([data-step]) i:first-child{flex:6;height:48vmin}`,
  `Array.from(stage.children).forEach((el,i)=>el.classList.toggle('open',step%5===i))`,
)
for (const [i, title, css] of [
  [
    18,
    '부채 모양으로 펼치는 갤러리',
    'i{position:absolute;transform-origin:50% 140%;width:25%}.active i{rotate:calc((var(--n) - 2)*18deg)}',
  ],
  [
    19,
    '깊이 방향으로 밀리는 입체 갤러리',
    'i{transform:rotateY(42deg)}.active i{transform:rotateY(-42deg) translateZ(3vmin)}',
  ],
  [
    20,
    '엇갈려 전환되는 세로 갤러리',
    'i{translate:0 -9vmin}i:nth-child(even){translate:0 9vmin}.active i{translate:0 9vmin}.active i:nth-child(even){translate:0 -9vmin}',
  ],
  [
    21,
    '가로 사진 띠에서 세로 목록으로',
    'i{position:absolute;width:16%;translate:calc((var(--n) - 2)*17vmin)}.active i{width:66%;height:10vmin;translate:0 calc((var(--n) - 2)*11vmin)}',
  ],
  [
    22,
    '뒤집히며 순서가 전환되는 사진 패널',
    'i{transition-delay:calc(var(--n)*45ms)}.active i{transform:rotateX(180deg);filter:hue-rotate(calc((4 - var(--n))*44deg))}',
  ],
])
  demo(
    i,
    title,
    'gallery',
    '배치 전환',
    art,
    tile + css,
    '',
    '갤러리의 다양한 방향 전환이라는 기사 주제로 독립 구현',
  )
for (const [i, title, css] of [
  [
    23,
    '모서리를 잘라내는 티켓 카드',
    'clip-path:polygon(15% 0,85% 0,100% 24%,100% 76%,85% 100%,15% 100%,0 76%,0 24%)',
  ],
  [24, '둥근 카드에서 나뭇잎 윤곽으로', 'border-radius:90% 4% 90% 4%;rotate:-8deg'],
  [
    25,
    '곡선 테두리가 겹치는 말풍선',
    'border-radius:56% 44% 50% 0;box-shadow:2vmin 2vmin #fb8666,4vmin 4vmin #7865d4',
  ],
])
  demo(
    i,
    title,
    'card',
    '윤곽 전환',
    '<i>FORM / 0' + (i - 22) + '</i>',
    `i{width:54vmin;height:31vmin;display:grid;place-items:center;background:#ffcb98;color:#241337;font:bold 5vmin Georgia;border-radius:3vmin;transition:all .6s;${i === 23 ? 'clip-path:polygon(0 0,100% 0,100% 0,100% 100%,100% 100%,0 100%,0 100%,0 0)' : ''}}.active i{${css}}`,
    '',
    '글에 소개된 다양한 경계 모양을 호환 CSS로 구현',
  )
for (const i of [26, 27])
  demo(
    i,
    i === 26 ? '스크롤 위치에 맞춰 채워지는 읽기 진행률' : '스크롤 거리에 맞춰 회전하는 도형',
    'graphics',
    '아래로 스크롤',
    '<article><b>Scroll ↓</b><i></i></article>',
    `article{height:55vmin;width:95%;overflow:auto;border-radius:1em;background:linear-gradient(#5661b4,#a96195);scroll-behavior:smooth}article:after{content:'';display:block;height:135vmin}b{padding:3vmin}i{position:sticky;top:18vmin;margin:auto;background:#ffdc85;${i === 26 ? 'width:80%;height:3vmin;transform-origin:left;scale:var(--p,.07) 1' : 'width:22vmin;height:22vmin;border-radius:15% 50%;rotate:calc(var(--p,0)*300deg)'}}`,
    `const a=stage.firstChild;a.scrollTop=step%2?a.scrollHeight:0`,
    '스크롤 진행률에 연결된 애니메이션',
  )
for (const x of examples.slice(-2))
  x.js +=
    ";stage.firstChild.onscroll=function(){this.style.setProperty('--p',Math.max(.07,this.scrollTop/(this.scrollHeight-this.clientHeight)))}"
demo(
  28,
  '글자가 한 글자씩 날아오는 타이틀',
  'text',
  '다시 재생',
  times(6, (i) => '<i style="--n:' + i + '">' + 'MOTION'[i] + '</i>'),
  `main{display:flex;justify-content:center;overflow:hidden;font:900 13vmin system-ui}i{color:#9fdcff;animation:fly .75s backwards;animation-delay:calc(var(--n)*90ms)}@keyframes fly{from{opacity:0;transform:translateY(-20vmin) rotate(-70deg)}}`,
  `stage.getAnimations({subtree:true}).forEach(a=>a.currentTime=0)`,
)
demo(
  30,
  '좋아요를 누르면 펼쳐지는 반응 목록',
  'button',
  '좋아요 전환',
  '<strong>♡ 24</strong><div>' +
    times(4, (i) => '<i style="--i:' + i + '">' + 'YANI'[i] + '</i>') +
    '</div>',
  `strong{font-size:10vmin;transition:color .3s}.active strong{color:#ff8799}div{display:flex}i{background:#a7dfff;color:#221254;padding:1em;border-radius:50%;transition:all .35s;transition-delay:calc(var(--i)*55ms);scale:0}.active i{scale:1}`,
  `stage.firstChild.textContent=step%2?'♥ 25':'♡ 24'`,
  '좋아요 수와 참여자 표시를 로컬 샘플 데이터로 구현',
)
demo(
  35,
  '기준점을 따라 이동하는 강조 표시',
  'navigation',
  '다음 메뉴',
  '<div><b>Work</b><b>Lab</b><b>About</b><i></i></div>',
  `div{display:flex;position:relative}b{width:25vmin;padding:1em 0}i{position:absolute;inset:0 auto 0 0;width:33.33%;border:2px solid #bcf786;border-radius:8vmin;transition:translate .45s}`,
  `stage.querySelector('i').style.translate=step%3*100+'%'`,
)
for (const [i, label, from, to] of [
  [39, '잘린 문장 끝에 대시 표시', 'The long road to the hills', 'The long road —'],
  [40, '글자 잘림과 말줄임표 비교', 'A trail of constellations', 'A trail of…'],
  [41, '남은 글자 수를 알려주는 생략 표시', 'A journey across quiet waters', 'A journey (+19)'],
  [42, '문장의 양쪽 생략 지점 표시', 'From dawn until midnight', '… dawn until …'],
]) {
  demo(
    i,
    label,
    'text',
    '너비 전환',
    '<i>' + from + '</i>',
    `i{font:5vmin/1.4 Georgia;white-space:nowrap;padding:.5em;width:100%;overflow:hidden;border:1px dashed #ffda93;transition:width .4s}.active i{width:68%}`,
    `stage.firstChild.textContent=step%2?'${to}':'${from}'`,
    '기사의 생략 부호 동작을 샘플 문장으로 비교한다',
  )
}
for (const [i, label, css] of [
  [43, '좁은 제목 글꼴과 대체 글꼴 비교', 'font-family:monospace;letter-spacing:.08em'],
  [44, '대체 글꼴에 따른 줄바꿈 변화', 'font-family:system-ui;font-size:10vmin'],
  [45, '글꼴이 바뀔 때 제목 크기 보정', 'font:700 6.6vmin/1.4 system-ui;letter-spacing:-.04em'],
]) {
  demo(
    i,
    label,
    'text',
    '글꼴 전환',
    '<i>Designing for the unexpected</i>',
    `i{font:italic 8vmin/1.1 Georgia;width:70%;text-align:left;border-left:.1em solid #fead99;padding-left:.35em;transition:letter-spacing .35s,font-size .35s}.active i{${css}}`,
    '',
    '외부 폰트 없이 대체 글꼴의 조판 차이를 확인하는 비교 실습',
  )
}
for (const i of [46, 47])
  demo(
    i,
    i === 46 ? '두 캐러셀의 독립 진행 표시' : '반대로 움직이는 캐러셀과 진행 막대',
    'slider',
    '다음 장',
    times(2, () => '<article>' + art + '<b></b></article>'),
    tile +
      `main{display:grid;height:auto}article{width:78vmin;display:flex;gap:2%;position:relative;padding-bottom:3vmin}i{height:20vmin;font-size:4vmin}b{position:absolute;bottom:0;height:1vmin;width:18%;background:#cbfa8a;transition:translate .4s}article:first-child b{translate:calc(var(--page,0)*111%)}article:last-child b{translate:calc(var(--other,0)*111%)}`,
    `stage.style.setProperty('--page',step%5);stage.style.setProperty('--other',${i === 46 ? 'Math.floor(step/2)%5' : '(5-step%5)%5'})`,
    '두 영역의 진행 막대 위치를 각각 계산하는 시연',
  )

// 각 격자에서 직접 입력하거나 셀을 선택해도 같은 결과를 확인할 수 있다.
const gridStyle = `main{grid-template-columns:repeat(6,1fr);width:54vmin;aspect-ratio:1;min-height:0}label,input,em{display:grid;place-content:center;width:100%;height:100%;color:white;font:600 4vmin monospace;text-align:center;cursor:pointer;transition:background .32s,color .32s,scale .32s}input{background:#262951;border:1px solid #171938}label{position:relative}label input{position:absolute;inset:0;opacity:0}label:focus-within{outline:2px dashed white}label:has(:checked){background:#643e98}canvas,svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}`
demo(
  31,
  '직접 입력한 단어 사이를 무작위 글자로 채우기',
  'form',
  '빈칸 채우기',
  times(
    36,
    (i) =>
      '<input aria-label="문자 ' + (1 + i) + '" maxlength="1" value="' + ('MOTION'[i] ?? '') + '">',
  ),
  gridStyle +
    `input[data-fill]{color:#87ebcd;animation:reveal .4s}@keyframes reveal{from{scale:0}}`,
  `for(const el of stage.children){if(!el.value||el.dataset.fill===el.value){el.value=String.fromCharCode(65+Math.floor(Math.random()*26));el.dataset.fill=el.value}}`,
)
for (const [i, word, title] of [
  [32, 'WAVE', '캔버스로 그리는 단어 표시선'],
  [33, 'FLOW', '체크박스로 연결하는 단어 강조'],
  [34, 'FLEX', '화면 크기에 맞춰 따라가는 단어 테두리'],
  [36, 'DRAW', 'SVG 선으로 그리는 정답 표시'],
  [37, 'HUES', '글자마다 색이 바뀌는 단어 찾기'],
  [38, 'TONE', '대각선으로 채워지는 컬러 퍼즐'],
]) {
  const indices = [0, 1, 2, 3].map((n) => (i === 38 ? 7 + n * 7 : i === 34 ? 7 + n * 6 : 13 + n))
  const letters = times(
    36,
    (k) =>
      '<label ' +
      (indices.includes(k) ? 'data-word' : '') +
      ' style="--i:' +
      indices.indexOf(k) +
      '"><input type="checkbox">' +
      (word[indices.indexOf(k)] ?? String.fromCharCode(65 + ((k * 17 + i) % 26))) +
      '</label>',
  )
  const shape =
    i === 32
      ? '<canvas width="360" height="360"></canvas>'
      : [34, 36].includes(i)
        ? '<svg viewBox="0 0 360 360"><rect x="' +
          (i === 34 ? 64 : 64) +
          '" y="' +
          (i === 34 ? 64 : 124) +
          '" width="' +
          (i === 34 ? 52 : 232) +
          '" height="' +
          (i === 34 ? 232 : 52) +
          '" rx="26" fill="none" stroke="#ffa973" stroke-width="5"/></svg>'
        : ''
  const css =
    gridStyle +
    `main:not(:has([data-word] input:not(:checked))) [data-word]{background:${i === 37 ? 'hsl(calc(var(--i)*74) 65% 44%)' : i === 38 ? '#db629d' : i === 33 ? '#157766' : '#405f89'};transition-delay:calc(var(--i)*60ms)}rect{stroke-dasharray:600;stroke-dashoffset:600;transition:stroke-dashoffset .5s}main:not(:has([data-word] input:not(:checked))) rect{stroke-dashoffset:0}`
  demo(
    i,
    title,
    'form',
    word + ' 위치 보기·숨기기',
    letters + shape,
    css,
    `for(const el of stage.querySelectorAll('[data-word] input'))el.checked=step%2===1;stage.dispatchEvent(new Event("change"))`,
  )
  if (i === 32)
    examples.at(-1).js +=
      `;stage.onchange=()=>{const c=stage.querySelector("canvas").getContext("2d");c.clearRect(0,0,360,360);if(stage.querySelectorAll("[data-word] input:checked").length===4){c.strokeStyle="#ffd173";c.lineWidth=5;c.beginPath();c.roundRect(64,124,232,52,26);c.stroke()}}`
}
demo(
  7,
  '체스판에서 나이트 이동 경로 보기',
  'graphics',
  '다음 위치',
  times(
    64,
    (i) =>
      '<b style="background:' + ((Math.floor(i / 8) + i) % 2 ? '#9471c8' : '#e5d4fb') + '"></b>',
  ) + '<i>♞</i>',
  `main{grid-template-columns:repeat(8,1fr);width:60vmin;height:60vmin}b{height:7.5vmin;width:100%}i{position:absolute;left:0;top:0;color:#10132b;font:6vmin/7.5vmin serif;width:7.5vmin;transition:translate .5s}`,
  `const k=[0,17,34,19,2,8][step%6];stage.lastChild.style.translate=k%8*7.5+'vmin '+Math.floor(k/8)*7.5+'vmin'`,
  '체스의 나이트 이동을 설명하는 독립 교육 예제',
)
