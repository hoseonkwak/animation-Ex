export const examples = [
  {
    slug: 'pen-01maeajcxk2j9yeb3t968pmd07',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/NWBZQRj',
    title: '선형·발산형·임계형 색상 척도 비교',
    section: 'dashboard',
    reason:
      '동일한 값에 대해 연속 보간, 가운데 기준색을 거치는 발산 보간, 임계값에 따른 구간 선택을 비교한다.',
    html: '<main><small>COLOR LAB　 /　 DATA 01</small><h1>선형 척도</h1><section></section><footer><span>−50</span><span>0</span><span>+50</span></footer><button>척도 변경</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{border:0;cursor:pointer;color:white;margin-top:4vmin;padding:13px 22px;border-radius:40px;font:600 15px system-ui}body{background:#141b27;color:#f0f2ee}main{width:min(84vw,780px)}small{font:600 13px monospace;letter-spacing:.2em;color:#b7c2d6}h1{font-size:clamp(28px,6vw,50px)}section{display:grid;grid-template-columns:repeat(21,1fr);gap:.3vw;align-items:center;height:30vmin}i{border-radius:1vmin;transition:background-color .31s}footer{display:flex;justify-content:space-between;margin:20px 0;font:18px monospace}button{background:#dae6fa;color:#1e2336}',
    js: "const chart=document.querySelector('section')\nconst blue=[45,149,255],ivory=[255,249,195],pink=[252,83,111]\nconst mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t))\nconst scales=[x=>mix(blue,pink,x),x=>x<.5?mix(blue,ivory,2*x):mix(ivory,pink,2*x-1),x=>x<.35?blue:x<.65?ivory:pink]\nlet index=0\nfor(let i=0;i<=20;i++){const bar=document.createElement('i');bar.title=String(i*5-50);bar.style.height=45+55*Math.abs(i-10)/10+'%';chart.append(bar)}\nfunction paint(){\n chart.dataset.scale=index\n document.querySelector('h1').textContent=['선형 척도','발산형 척도','임계형 척도'][index]\n Array.from(chart.children).forEach((bar,i)=>bar.style.backgroundColor='rgb('+scales[index](i/20).join(',')+')')\n}\npaint()\ndocument.querySelector('button').onclick=()=>{index=(index+1)%3;paint()}",
    expected: {
      selector: 'section[data-scale="1"] i:nth-child(11)',
    },
  },
  {
    slug: 'pen-01maeajd9g5fxwq4jma73x5329',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/PovbBdK',
    title: '가상 요소를 기준으로 붙는 주석 팝오버',
    section: 'modal',
    reason:
      '버튼 가장자리의 가상 요소에 기준점을 부여하고 안내 상자를 그 아래에 띄운다. 기준점은 테두리로 표시한다.',
    html: '<main><strong>PRINT GUIDE</strong><p>인쇄 전 확인할<br><button popovertarget="tip">재단 여백</button></p><article id="tip" popover>종이 끝에서 3mm 안쪽에<br>중요한 내용을 배치하세요.</article></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{border:0;cursor:pointer;color:white;margin-top:4vmin;padding:13px 22px;border-radius:40px;font:600 15px system-ui}body{background:#e4decf;color:#193a35}main{width:min(74vw,480px);padding:6vmin 0;border-top:2px solid}strong{letter-spacing:.16em;font:600 16px monospace}p{font:700 clamp(28px,8vmin,64px)/1.22 serif;letter-spacing:-.08em;margin:4vmin 0 12vmin}button{position:relative;padding:0;margin:0;color:#134f45;background:none;font:inherit;letter-spacing:inherit;text-decoration:underline solid #619989 .06em;text-underline-offset:.13em}button:before{content:"";position:absolute;inset:-.1em -.16em -.27em -.16em;outline:2px dashed #c43e2f;anchor-name:--foot}button:after{content:"✳";position:absolute;font:18px system-ui;top:0;right:-1.7em;color:#b84a32}article{position:fixed;inset:auto;left:12vw;top:59%;margin:0;border:0;padding:18px 23px;line-height:1.6;color:#fff;background:#163f39;border-radius:0 18px 18px;box-shadow:0 12px 35px #23392738;max-width:78vw;position-anchor:--foot;top:anchor(bottom,59%);left:anchor(left,12vw)}article:popover-open{animation:appear .22s ease-out}@keyframes appear{from{opacity:0;translate:0 -10px}}',
    js: "const note=document.querySelector('article')\nnote.ontoggle=e=>document.querySelector('button').setAttribute('aria-expanded',String(e.newState==='open'))",
    expected: {
      selector: 'article:popover-open',
    },
  },
  {
    slug: 'pen-01maeajdrq0drvgg2n465jfnz1',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/VwOLmdX',
    title: '선택한 색상 옆에 붙는 앵커 팝오버',
    section: 'modal',
    reason:
      '세 색상 버튼이 하나의 팝오버를 공유한다. 팝오버가 열린 버튼의 오른쪽 모서리에 배치되고 선택한 색상 값을 표시한다.',
    html: '<main><h1>Palette / 03</h1><nav><button style="--tone:#5551e8">Iris</button><button style="--tone:#ba3857">Rose</button><button style="--tone:#17796d">Jade</button></nav><aside popover><small>HEX COLOR</small><strong></strong></aside></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{border:0;cursor:pointer;color:white;margin-top:4vmin;padding:13px 22px;border-radius:40px;font:600 15px system-ui}body{background:#13151e;color:#ede8db}main{width:min(82vw,460px)}h1{font:italic clamp(32px,7vmin,62px) Georgia}nav{display:grid;gap:10px;width:44%}button{background:var(--tone);height:clamp(54px,13vmin,89px);border-radius:16px;font:600 21px system-ui;margin:0}button[aria-expanded=true]{anchor-name:--swatch;outline:2px solid white;outline-offset:2px}aside{position:fixed;inset:auto;position-anchor:--swatch;top:anchor(top,45%);left:calc(anchor(right,45%) + 14px);padding:16px 18px;border-radius:14px;border:0;margin:0;color:#17191f;background:#fffcf4;box-shadow:0 9px 30px #0004}aside:popover-open{animation:open .24s}small{letter-spacing:.12em;font-size:10px}strong{display:block;font:700 clamp(16px,4vmin,23px) monospace;margin-top:6px}@keyframes open{from{opacity:0;translate:-12px 0}}',
    js: "const tip=document.querySelector('aside'),buttons=document.querySelectorAll('button')\nfor(const button of buttons){\n button.onclick=()=>{\n  const code=button.style.getPropertyValue('--tone')\n  for(const b of buttons)b.setAttribute('aria-expanded',String(b===button))\n  tip.dataset.tone=button.textContent\n  tip.querySelector('strong').textContent=code\n  tip.showPopover()\n }\n}\ntip.ontoggle=e=>{if(e.newState==='closed')for(const b of buttons)b.setAttribute('aria-expanded','false')}",
    expected: {
      selector: 'aside[data-tone="Iris"]:popover-open',
    },
  },
  {
    slug: 'pen-01maeaje7wxc8bp4j99mm78pvb',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/YzLvvbm',
    title: '블렌드 모드와 반전으로 바꾸는 망점 인쇄',
    section: 'background',
    reason:
      '같은 망점 마스크에 multiply와 screen 합성 및 명암 반전을 적용해 잉크와 빛의 차이를 비교한다.',
    html: '<main><figure><i></i><b>INK</b></figure><button>곱하기 → 스크린</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{border:0;cursor:pointer;color:white;margin-top:4vmin;padding:13px 22px;border-radius:40px;font:600 15px system-ui}body{background:#f8e6c8;color:#242935}main{text-align:center}figure{margin:0;position:relative;width:min(80vw,81vh);aspect-ratio:1.35;isolation:isolate;background:linear-gradient(140deg,#067f8b 12%,#ff8570 45%,#fdbe3c 88%);overflow:hidden}i{position:absolute;inset:-15%;background:radial-gradient(closest-side,#111,transparent) 0 0 / 14px 14px,radial-gradient(circle,#fff 14%,#727272 68%);transform:rotate(-22deg);mix-blend-mode:multiply;filter:contrast(32) invert(0);transition:filter .33s}figure.light i{filter:contrast(32) invert(1);mix-blend-mode:screen}b{position:absolute;inset:0;display:grid;place-items:center;font:1000 min(33vw,32vh) Arial;letter-spacing:-.06em;color:#141628}button{background:#17283b}',
    js: "const paper=document.querySelector('figure')\ndocument.querySelector('button').onclick=e=>{e.currentTarget.textContent=paper.classList.toggle('light')?'스크린 → 곱하기':'곱하기 → 스크린'}",
    expected: {
      selector: 'figure.light i',
    },
  },
  {
    slug: 'pen-01maeajetzd23a0kbhjqya2v95',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/YzwJMOj',
    title: '세 가지 색으로 짜는 반복 줄무늬',
    section: 'background',
    reason:
      '세 구간을 정의한 repeating-linear-gradient로 연속 사선을 그리고 방향과 반복 폭을 조작한다.',
    html: '<main><article><h1>RIBBON</h1></article><button>사선 바꾸기</button><input type="range" aria-label="띠 간격" min="6" max="64" value="24"></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{border:0;cursor:pointer;color:white;margin-top:4vmin;padding:13px 22px;border-radius:40px;font:600 15px system-ui}@property --angle{syntax:"<angle>";inherits:true;initial-value:35deg}body{background:#22224a}main{width:min(85vw,840px);text-align:center}article{--w:24px;background:repeating-linear-gradient(var(--angle),#f79368 0 var(--w),#391976 var(--w) calc(var(--w)*2),#61dfa7 calc(var(--w)*2) calc(var(--w)*3));height:55vmin;display:grid;place-items:center;transition:--angle .4s}article.cross{--angle:145deg}h1{font:900 9vmin Arial;color:#fff4d8;background:#22224a;padding:.24em .48em;letter-spacing:.07em}button{background:#ff9763;color:#231944}input{display:block;accent-color:#6bffc1;width:52%;margin:20px auto}',
    js: "const stripes=document.querySelector('article')\ndocument.querySelector('button').onclick=()=>stripes.classList.toggle('cross')\ndocument.querySelector('input').oninput=e=>stripes.style.setProperty('--w',e.target.value+'px')",
    expected: {
      selector: 'article.cross',
    },
  },
  {
    slug: 'pen-01maeajfa0xkw0byz11pqq3k0s',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/vYbrpbX',
    title: '스크롤 경계를 고정하는 오버스크롤 제어',
    section: 'navigation',
    reason:
      '고정 사이드바 옆에서 끝까지 스크롤해 보며 문서와 스크롤 영역의 overscroll-behavior를 전환한다. 탄성 효과 자체는 브라우저와 입력 장치에 따라 다르다.',
    html: '<main><header><h1>Route 04</h1><button>경계 고정하기</button></header><section><aside>START<br>·<br>·<br>·<br>END</aside><article tabindex="0"><p>01　새벽 부두</p><p>02　유리 정원</p><p>03　푸른 언덕</p><p>04　산책로 끝</p></article></section><output>기본 스크롤 · auto</output></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{border:0;cursor:pointer;color:white;margin-top:4vmin;padding:13px 22px;border-radius:40px;font:600 15px system-ui}body{background:#e5f1ee;color:#183944}main{width:min(90vw,660px)}header,section{display:flex;align-items:center;justify-content:space-between}h1{font:italic bold clamp(24px,6vmin,46px) Georgia}button{margin:0;padding:12px 14px;background:#16454d}section{align-items:stretch;background:#17464c;border-radius:22px;overflow:hidden}aside{width:24%;display:grid;place-items:center;text-align:center;color:#bbffcf;font:600 clamp(12px,3vmin,23px)/1.9 monospace}article{width:76%;height:min(54vh,470px);overflow-y:auto;scrollbar-color:#183944 #fcf6da}p{height:min(35vh,300px);margin:0;display:grid;place-items:center;background:#fdeab9;font-weight:800;font-size:clamp(17px,4vmin,36px)}p:nth-child(2){background:#f49d6f}p:nth-child(3){background:#bee2fc}p:last-child{background:#a8e7b3}output{display:block;margin-top:16px;font:600 16px monospace}html.lock,html.lock article{overscroll-behavior:none}',
    js: "const feed=document.querySelector('article')\ndocument.querySelector('button').onclick=e=>{\n const locked=document.documentElement.classList.toggle('lock')\n e.currentTarget.textContent=locked?'경계 풀기':'경계 고정하기'\n document.querySelector('output').textContent=locked?'경계 고정 · none':'기본 스크롤 · auto'\n feed.scrollTop=locked?feed.scrollHeight:0\n}",
    expected: {
      selector: 'html.lock article p:last-child',
    },
  },
  {
    slug: 'pen-01maeajfx4rg9856g0747svb0m',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/WNPzXew',
    title: '스크롤 타임라인으로 겹친 산맥 시차',
    section: 'background',
    reason:
      '같은 스크롤 진행률을 거리별 산 레이어에 다르게 연결해 전경이 배경보다 빠르게 움직이도록 한다.',
    html: '<main><section tabindex="0"><article><div><i></i><i></i><i></i><h1>Ridge</h1></div></article></section><button>풍경 스크롤</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{border:0;cursor:pointer;color:white;margin-top:4vmin;padding:13px 22px;border-radius:40px;font:600 15px system-ui}body{background:#261b36;color:white}main{text-align:center}section{width:min(88vw,920px);height:min(62vh,540px);overflow:auto;scroll-timeline:--valley y;overscroll-behavior:contain}article{height:260%}div{background:radial-gradient(circle at 60% 31%,#fff4bc 10%,transparent 10.3%),linear-gradient(#c783a3,#ffcca5);height:min(62vh,540px);position:sticky;top:0;overflow:hidden}i{position:absolute;bottom:-70%;left:-5%;width:110%;height:138%;--rise:-8%;background:#b76382;clip-path:polygon(0 38%,30% 0,65% 36%,83% 8%,100% 29%,100% 100%,0 100%);animation:rise linear both;animation-timeline:--valley}i:nth-child(2){height:122%;--rise:-20%;background:#73416c;scale:-1 1}i:nth-child(3){height:100%;--rise:-40%;background:#302040}h1{position:absolute;left:7%;top:8%;font:italic 11vmin Georgia;margin:0;color:#fff8e0}button{background:#ffbc88;color:#301735}@keyframes rise{to{transform:translateY(var(--rise))}}',
    js: "const scroller=document.querySelector('section')\nconst btn=document.querySelector('button')\nscroller.onscroll=()=>{scroller.dataset.end=String(scroller.scrollTop>scroller.clientHeight)}\nbtn.onclick=()=>scroller.scrollTop=scroller.scrollTop>0?0:scroller.scrollHeight",
    expected: {
      selector: 'section[data-end="true"] i:nth-child(3)',
    },
  },
  {
    slug: 'pen-01maeajgcc78jmedpjg056pf9k',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/vYzqaNO',
    title: '목록 선택에 반응하는 그리드 열 확장',
    section: 'gallery',
    reason:
      '공통 부모의 :has()로 목록의 hover 또는 선택 상태를 읽어 오른쪽 세 그리드 열 비율을 바꾼다.',
    html: '<main><nav><button>01. 모래</button><button aria-pressed="true">02. 파도</button><button>03. 노을</button></nav><section><b>1</b><b>2</b><b>3</b></section></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{border:0;cursor:pointer;color:white;margin-top:4vmin;padding:13px 22px;border-radius:40px;font:600 15px system-ui}body{background:#e5dfcf;color:#2e2b2a}main{display:flex;gap:3vmin;align-items:center;width:min(92vw,920px)}nav{display:grid;gap:6px;flex:none}button{padding:14px 4px;border-radius:0;margin:0;font:600 clamp(13px,3vmin,22px) system-ui;background:none;color:inherit;border-bottom:1px solid #28262155}button[aria-pressed=true]{color:#a64829;border-bottom:3px solid}section{display:grid;grid-template-columns:1fr 4fr 1fr;transition:grid-template-columns .37s;gap:5px;flex:1;min-width:0}b{min-width:0;overflow:hidden;height:56vmin;display:grid;align-items:end;justify-items:center;color:#ffedcb;font:italic 15vmin Georgia;background:radial-gradient(circle at 40% 28%,#fae7a6 12%,transparent 12.5%),linear-gradient(140deg,#dc9261 58%,#89432b 58.2%)}b+b{background:repeating-radial-gradient(ellipse at 80% 10%,#165358 0 14px,#80bcaa 15px 18px)}b:last-child{background:linear-gradient(165deg,#ffd088,#bc3c54 61%,#481f47 61.3%)}main:has(button:nth-child(1)[aria-pressed=true]) section,main:has(button:nth-child(1):hover) section{grid-template-columns:4fr 1fr 1fr}main:has(button:nth-child(3)[aria-pressed=true]) section,main:has(button:nth-child(3):hover) section{grid-template-columns:1fr 1fr 4fr}main:has(button:nth-child(2):hover) section{grid-template-columns:1fr 4fr 1fr}',
    js: "const buttons=document.querySelectorAll('button')\nbuttons.forEach(button=>button.onclick=()=>buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button))))",
    expected: {
      selector: 'button:first-child[aria-pressed="true"]',
    },
  },
]
