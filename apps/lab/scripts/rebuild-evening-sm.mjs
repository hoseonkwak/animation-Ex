export const examples = [
  {
    slug: 'pen-01maeajnx1j9qztpq1qp042th7',
    canonicalUrl: 'https://codepen.io/editor/smashingmag/pen/01a15e95-4cbe-77bd-9128-685d2c75cc56',
    title: '스크롤에 따라 서로 다른 속도로 엇갈리는 마키 타이포그래피',
    section: 'text',
    reason:
      'Smashing Magazine CSS random() 글의 다섯 번째 데모를 바탕으로 스크롤 비율에 맞춰 행마다 다른 거리와 교대 방향으로 문구를 이동시킨다.',
    html: '<main><header>FIELD NOTES\u3000/\u3000VOL. 05</header><section><p>RIVER</p><p>ORBIT</p><p>TIDAL</p><p>PHASE</p></section><button>아래로 이동 ↓</button></main>',
    css: `*{box-sizing:border-box}body{margin:0;height:200vh;background:#142317;color:#e4ecbb;font:14px system-ui}main{position:sticky;top:0;display:grid;align-content:center;justify-items:center;overflow:hidden;height:100vh}header{letter-spacing:.22em;font:14px monospace}section{width:100vw;margin:5vmin 0}p{display:flex;justify-content:center;white-space:nowrap;font:bold min(19vw,14vh)/1 Arial,sans-serif;letter-spacing:-.06em;margin:0;will-change:transform}p:nth-child(even){-webkit-text-stroke:1px #e4ecbb;color:transparent}p:nth-child(3){color:#ee8051}button{padding:12px 23px;border:0;border-radius:28px;background:#e4ecbb;color:#142317;font-weight:bold;cursor:pointer}`,
    js: `const jump=document.querySelector('button'),rows=Array.from(document.querySelectorAll('p'),(el,i)=>{el.textContent=(el.textContent+' ✳ ').repeat(7);return {el,travel:(18+i*6+Math.random()*5)*(i%2?1:-1)}})
function drift(){const p=Math.min(1,scrollY/innerHeight);for(const row of rows)row.el.style.transform='translateX('+(p-.5)*row.travel*2+'vw)';jump.textContent=p>.5?'처음으로 ↑':'아래로 이동 ↓';jump.dataset.position=p>.5?'bottom':'top'}
jump.onclick=()=>scrollTo(0,scrollY>innerHeight/2?0:innerHeight);addEventListener('scroll',drift);addEventListener('resize',drift);drift()`,
    expected: { selector: 'button[data-position="bottom"]' },
  },
  {
    slug: 'pen-01maeajps799hsspj4n3kxykr5',
    canonicalUrl: 'https://codepen.io/smashingmag/pen/emgwwGJ',
    title: 'SMIL 종료 시점보다 먼저 시작하는 겹침 전환',
    section: 'graphics',
    reason:
      'SMIL 타이밍 글에서 앞 동작이 끝나기 300ms 전에 다음 동작을 시작하는 음수 오프셋을 설명한다. 두 도형이 바통을 넘기는 시점에 적용했다.',
    html: `<main><small>SMIL\u3000/\u3000END − 300ms</small><svg viewBox="0 0 340 160" aria-label="두 색의 원이 가운데서 교차하는 릴레이"><defs><pattern id="ticks" width="20" height="12" patternUnits="userSpaceOnUse"><path d="M0 0v12" stroke="#897b70" stroke-width="2"/></pattern></defs><rect y="132" width="340" height="12" fill="url(#ticks)"/><path d="M40 70H300M170 12v116" stroke="#b9a694" stroke-dasharray="4 4"/><circle r="36" cx="40" cy="70" fill="#df5227"><animate id="first" attributeName="cx" begin="indefinite" dur="1s" from="40" to="170" fill="freeze"/><animate attributeName="opacity" begin="first.end-0.3s" dur="0.3s" from="1" to="0" fill="freeze"/></circle><circle cx="170" cy="70" r="36" opacity="0" fill="#244eb8"><animate attributeName="opacity" begin="first.end-0.3s" dur="0.3s" from="0" to="1" fill="freeze"/><animate attributeName="cx" begin="first.end-0.3s" dur="1s" values="170;170;300" keyTimes="0;0.3;1" fill="freeze"/></circle></svg><p>첫 원이 멈추기 0.3초 전, 다음 원이 나타납니다.</p><button>릴레이 시작</button></main>`,
    css: `body{display:grid;place-items:center;margin:0;min-height:100vh;background:#f9f3e7;color:#3c302b;font:14px system-ui}main{width:min(82vw,590px);text-align:center}small{font:bold 15px monospace;letter-spacing:.16em}svg{display:block;margin:3vmin 0;width:100%}p{word-break:keep-all}button{border:none;background:#382e26;border-radius:40px;color:white;padding:14px 26px;cursor:pointer;font-weight:bold}`,
    js: `const start=document.querySelector('button'),first=document.querySelector('#first'),scene=document.querySelector('svg');start.onclick=()=>{scene.setCurrentTime(0);first.beginElement();start.disabled=true;start.textContent='진행 중';setTimeout(()=>{start.disabled=false;start.textContent='다시 보기'},1740)}`,
    expected: { selector: 'button:disabled' },
  },
  {
    slug: 'pen-01maeajq9e8rj3vg684jp9cqkm',
    canonicalUrl: 'https://codepen.io/smashingmag/pen/wBJYpPJ',
    title: '컨테이너 폭에 맞춰 재배치되는 기사와 댓글 카드',
    section: 'card',
    reason:
      '현대 CSS 글의 수정된 PR 데모에서 폭을 갖는 부모 컨테이너와 자식 이미지로 한정한 :has()를 활용해 댓글 아바타의 영향을 분리하는 원리를 참고했다.',
    html: `<main><header><label>패널 너비 <output></output></label><button>좁게 보기</button></header><div class="panel"><article><figure role="img" aria-label="노을이 비치는 산맥"></figure><section><small>WEEKEND\u3000/\u300008</small><h1>해질녘 산책</h1><p>붉게 물든 능선을 지나 숲길을 오래 걸었다.</p></section><aside><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#78a195"/><circle cx="20" cy="15" r="7" fill="#fef3de"/><path d="M8 33Q20 10 32 33" fill="#fef3de"/></svg><p>윤서 · 내일도 함께 걸어요.</p></aside></article></div></main>`,
    css: `*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;background:#e5e9e6;color:#20382d;font:14px system-ui}main{width:min(91vw,680px)}header,aside{display:flex;align-items:center;gap:12px}header{justify-content:space-between;margin-bottom:18px}button{cursor:pointer;padding:12px 18px;background:#1b4839;color:#fff;border:0;border-radius:24px}.panel{container:story / inline-size;width:100%;margin:auto;transition:width .32s ease}.panel.compact{width:min(76%,274px)}article{display:grid;overflow:hidden;background:#fffdf4;border-radius:19px;box-shadow:0 18px 34px #22442412}figure{margin:0;min-height:154px;background:linear-gradient(150deg,transparent 57%,#305751 57.2%),linear-gradient(22deg,#9e4431 44%,transparent 44.2%),radial-gradient(circle at 62% 30%,#fff3bd 12%,transparent 12.3%),#ef9458}section,aside{padding:16px}aside{border-top:1px solid #ddd;grid-column:1/-1}aside svg{width:32px;flex:none}aside p{line-height:1.7;margin:0}article:has(>figure)>section>p{margin:0;line-height:1.52;word-break:keep-all}h1{margin:8px 0;font-size:clamp(20px,7cqw,32px)}@container story (min-width:310px){article{grid-template-columns:40% 60%}}`,
    js: `const panel=document.querySelector('.panel'),toggle=document.querySelector('button');new ResizeObserver(()=>document.querySelector('output').textContent=Math.round(panel.clientWidth)+'px').observe(panel);toggle.onclick=()=>{const compact=panel.classList.toggle('compact');toggle.textContent=compact?'넓게 보기':'좁게 보기'}`,
    expected: { selector: '.panel.compact article' },
  },
  {
    slug: 'pen-01maeajqztq9dywbs7wgrt0xt6',
    canonicalUrl: 'https://codepen.io/smashingmag/pen/xbgooXq',
    title: 'SMIL 시작 기준으로 앞서고 뒤따르는 세 개의 신호',
    section: 'graphics',
    reason:
      'SMIL 글의 syncbase.begin 예시처럼 공통 시작 시각을 기준으로 음수·양수 오프셋을 부여한다. 음수 오프셋 신호는 이미 진행된 지점에서 나타난다.',
    html: `<main><h1>시차 실험실</h1><svg viewBox="0 0 350 210" aria-label="0.4초씩 차이 나는 세 신호"><g fill="#c5d6ed" font-size="13"><text x="4" y="50">−0.4s</text><text x="4" y="110">기준</text><text x="4" y="170">+0.4s</text></g><g stroke="#445674" stroke-width="12" stroke-linecap="round"><path d="M75 45H322M75 105H322M75 165H322"/></g><circle r="15" cx="75" cy="45" fill="#f987a0"><animate attributeName="cx" from="75" to="322" begin="pulse.begin-0.4s" dur="1.8s" fill="freeze"/></circle><circle r="15" cx="75" cy="105" fill="#83e8d4"><animate id="pulse" attributeName="cx" from="75" to="322" begin="indefinite" dur="1.8s" fill="freeze"/></circle><circle r="15" cx="75" cy="165" fill="#fcc374"><animate attributeName="cx" from="75" to="322" begin="pulse.begin+0.4s" dur="1.8s" fill="freeze"/></circle></svg><button>신호 보내기</button></main>`,
    css: `body{margin:0;display:grid;min-height:100vh;place-items:center;background:#101829;color:#e5f1ff;font:16px system-ui}main{width:min(77vw,530px);padding:4vmin;border-radius:24px;background:#192740;text-align:center}svg{display:block;width:100%}h1{font-size:clamp(20px,4vw,32px);margin:0}button{padding:13px 28px;border:0;border-radius:12px;color:#132134;background:#83e8d4;cursor:pointer;font-weight:700}button:disabled{background:#fcbf72}`,
    js: `const trigger=document.querySelector('button'),pulse=document.querySelector('#pulse'),svg=document.querySelector('svg');trigger.onclick=()=>{svg.setCurrentTime(0);pulse.beginElement();trigger.disabled=true;trigger.textContent='신호 전송 중';setTimeout(()=>{trigger.disabled=false;trigger.textContent='다시 보내기'},2250)}`,
    expected: { selector: 'button:disabled' },
  },
  {
    slug: 'pen-01maeajrgj6yrh12dwp5cdgyyt',
    canonicalUrl: 'https://codepen.io/editor/smashingmag/pen/01a15e91-4bac-765e-b04e-a53636759163',
    title: '폭과 높이의 난수 공유 여부에 따른 타일 비율 비교',
    section: 'graphics',
    reason:
      'CSS random() 글의 uncached와 cached 비교처럼 윗줄은 가로·세로 난수를 분리하고 아랫줄은 타일별로 같은 값을 사용해 비율을 유지한다. 실제 치수를 숫자로 표시한다.',
    html: '<main><h1>난수와 비율</h1><h2>각각 뽑기\u3000/\u3000직사각형</h2><section></section><h2>같은 값 쓰기\u3000/\u3000정사각형</h2><section></section><button>크기 다시 뽑기</button></main>',
    css: `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f0eafc;color:#342550;font:15px system-ui}main{width:min(90vw,700px);text-align:center}h1{font-size:clamp(23px,5vw,38px);margin:0}h2{text-align:left;font-size:14px;margin:22px 0 0}section{display:grid;grid-template-columns:repeat(4,1fr);align-items:center;justify-items:center;background:#ffffff90;border-radius:20px;padding:8px 0 26px;height:clamp(110px,24vw,180px);margin-top:9px}i{background:#8056db;box-shadow:0 4px 0 #553490;border-radius:14%;position:relative;transition:width .31s,height .31s,rotate .31s}section+*+section i{background:#ee7d48;box-shadow:0 4px 0 #af522b}i:after{content:attr(data-size);white-space:nowrap;position:absolute;left:50%;top:calc(100% + 7px);transform:translateX(-50%);font:11px monospace}button{margin-top:24px;background:#372457;color:white;border:0;padding:14px 24px;border-radius:40px;font-weight:700;cursor:pointer}`,
    js: `const rows=document.querySelectorAll('section'),shuffle=document.querySelector('button');for(const row of rows)for(let i=0;i<4;i++)row.append(document.createElement('i'))
function draw(){const max=Math.min(124,innerWidth*.17),size=()=>Math.round(max*(.5+Math.random()*.5));rows.forEach((row,index)=>{for(const tile of row.children){let w=size(),h=index?w:size();if(!index&&w===h)h-=4;tile.style.width=w+'px';tile.style.height=h+'px';tile.style.rotate=(Math.random()*7-3.5)+'deg';tile.dataset.size=w+'×'+h}})}
let roll=0;shuffle.onclick=()=>{draw();shuffle.dataset.roll=String(++roll);shuffle.textContent='크기 다시 뽑기 · '+roll};addEventListener('resize',draw);draw()`,
    expected: { selector: 'button[data-roll="1"]' },
  },
]
