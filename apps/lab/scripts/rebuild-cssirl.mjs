export const examples = [
  {
    slug: 'pen-01mae5m0rr5ss7530797rgt623',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/PoEGXjM',
    title: '큰 좌표를 작은 차트로 옮기는 선형 스케일',
    section: 'dashboard',
    reason:
      '넓은 영역에서 좁은 영역으로 좌표를 변환하는 원리를 비율 계산과 포인터 이동으로 재현했다.',
    html: '<main><header>01 · DOMAIN / RANGE</header><section><div><i></i><b>1000 × 600</b></div><div><i></i><b>250 × 150</b></div></section><output></output><button>좌표 바꾸기</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{font:600 15px system-ui;cursor:pointer;border:0;border-radius:100px;padding:13px 23px;margin-top:4vmin}body{background:#0b1723;color:#b8efed}main{width:min(84vw,780px)}header,output{display:block;font:600 clamp(12px,2.6vmin,20px) monospace;letter-spacing:.08em}section{display:flex;gap:5%;align-items:center;margin:5vmin 0}div{width:68%;position:relative;aspect-ratio:5/3;background:linear-gradient(#2d4a5f 1px,transparent 1px),linear-gradient(90deg,#2d4a5f 1px,transparent 1px),#112737;background-size:10% 16.667%;border:1px solid #47758a;cursor:crosshair;touch-action:none}div+div{width:27%;background-color:#183a43;cursor:default}b{position:absolute;bottom:105%;font:clamp(9px,1.7vmin,13px) monospace;white-space:nowrap}i{position:absolute;transform:translate(-50%,-50%);height:9%;aspect-ratio:1;border-radius:50%;background:#80ffbd;box-shadow:0 0 1.4em #70ffbf;transition:left .26s,top .26s}i:before,i:after{content:"";position:absolute;inset:-60% 47%;background:#fff}i:after{transform:rotate(90deg)}button{background:#8befc6;color:#08222d}',
    js: "const area=document.querySelector('div'), dots=document.querySelectorAll('i'), out=document.querySelector('output')\nfunction plot(x,y){\n for(const dot of dots){dot.style.left=x*100+'%';dot.style.top=y*100+'%'}\n out.dataset.position=String(Math.round(1000*x));out.textContent=Math.round(1000*x)+', '+Math.round(600*y)+' → '+Math.round(250*x)+', '+Math.round(150*y)\n}\narea.onpointermove=e=>{const r=area.getBoundingClientRect();plot((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}\nlet right=false\ndocument.querySelector('button').onclick=()=>{right=!right;plot(right ? .84:.24,right ? .24:.7)}\nplot(.24,.7)",
    expected: {
      selector: 'output[data-position="840"]',
    },
  },
  {
    slug: 'pen-01mae5m190mt7g7va199radkff',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/QWRKzRy',
    title: '본문 각주를 말풍선으로 여는 토글 팁',
    section: 'modal',
    reason: '문장 속 각주 링크를 버튼으로 점진적으로 바꿔 해당 위치에서 참고 설명을 펼친다.',
    html: '<main><small>FIELD NOTES　 /　 01</small><h1>종이 위의 숨</h1><p>비워 둔 공간<a href="#note">1</a> 덕분에<br>글자는 더 선명해진다.</p><aside id="note">여백은 글자가 없는 공간입니다. 시선이 잠시 쉴 수 있게 해줍니다.</aside></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{font:600 15px system-ui;cursor:pointer;border:0;border-radius:100px;padding:13px 23px;margin-top:4vmin}body{background:#efe7d9;color:#2f3a2b}main{width:min(78vw,540px);padding:7vmin 2vmin;border-block:1px solid #a5a793}small{font:700 13px monospace;letter-spacing:.2em;color:#996128}h1{font:700 clamp(32px,9vmin,72px) serif;letter-spacing:-.08em;margin:.5em 0}p{font:500 clamp(18px,4.8vmin,32px)/1.8 serif;letter-spacing:-.06em;margin:0}button{vertical-align:super;margin:0 .2em;padding:0;height:1.5em;width:1.5em;border-radius:50%;font:bold .7em serif;background:#ae482d;color:white;anchor-name:--note}button[aria-expanded=true]{background:#213d31}aside{box-sizing:border-box;position:fixed;inset:auto;margin:0;left:10vw;bottom:57vh;width:min(72vw,300px);font-size:16px;line-height:1.6;color:white;background:#213d31;border:0;border-radius:16px;padding:1em 1.3em;box-shadow:0 14px 32px #3333}aside:popover-open{animation:tip .25s ease-out}@supports (left:anchor(center)){aside{position-anchor:--note;left:clamp(4vw,anchor(center),calc(96vw - min(72vw,300px)));bottom:calc(anchor(top) + 9px)}}@keyframes tip{from{opacity:0;translate:0 10px}}',
    js: "const note=document.querySelector('aside'), ref=document.querySelector('a')\nif('showPopover' in note){\n note.popover='auto'\n const toggle=document.createElement('button')\n toggle.textContent=ref.textContent;toggle.setAttribute('aria-label','각주 설명');toggle.setAttribute('aria-expanded','false')\n toggle.popoverTargetElement=note\n note.ontoggle=()=>toggle.setAttribute('aria-expanded',String(note.matches(':popover-open')))\n ref.replaceWith(toggle)\n}",
    expected: {
      selector: 'aside:popover-open',
    },
  },
  {
    slug: 'pen-01mae5m1ya7k3mwf432k7qxr4y',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/MWdwbGK',
    title: '버튼 위치에 붙는 네이티브 팝오버',
    section: 'modal',
    reason: '브라우저의 popover 기능과 CSS anchor를 사용해 버튼에 맞춰 패널을 표시한다.',
    html: '<main><h1>Orbit</h1><button popovertarget="panel" aria-label="궤도 정보 열기">＋</button><article id="panel" popover><b>ORBIT 03</b><p>공전 주기　365일</p><small>바깥을 눌러 닫기</small></article></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{font:600 15px system-ui;cursor:pointer;border:0;border-radius:100px;padding:13px 23px;margin-top:4vmin}body{background:#111327;color:#eeeaff;overflow:hidden}main{position:relative;width:75vmin;height:48vmin;border:1px solid #887bde;border-radius:50%;background:radial-gradient(circle,#ffd57e 7%,#fd804588 8%,transparent 34%)}main:before{content:"";position:absolute;inset:10%;border:1px dashed #ebbaff60;border-radius:50%}h1{position:absolute;top:60%;left:50%;translate:-50% 0;margin:0;color:#ffc77a;letter-spacing:.26em;font:500 5vmin system-ui}button{position:absolute;left:50%;bottom:-24px;translate:-50% 0;background:#c4b7ff;color:#211849;anchor-name:--dot;margin:0;width:48px;height:48px;padding:0;font-size:26px}article{position:fixed;margin:0;inset:auto;bottom:calc(50% - 24vmin + 38px);left:50%;translate:-50% 0;background:#f0ebff;color:#211849;padding:22px 28px;border:none;border-radius:22px;width:max-content;box-shadow:0 18px 50px #02041877}article:popover-open{animation:open .28s ease-out}article b{letter-spacing:.12em;color:#7554e2}@supports(left:anchor(center)){article{position-anchor:--dot;bottom:calc(anchor(top) + 12px);left:anchor(center)}}@keyframes open{from{opacity:0;scale:.85;transform-origin:center bottom}}',
    js: "const panel=document.querySelector('article'),trigger=document.querySelector('button')\npanel.ontoggle=event=>{trigger.textContent=event.newState==='open'?'−':'＋'}",
    expected: {
      selector: 'article:popover-open',
    },
  },
  {
    slug: 'pen-01mae5m2kh1sz2necmdqr56kth',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/RwjKEGa',
    title: '썸네일 비율을 바꾸는 풍경 갤러리',
    section: 'gallery',
    reason: '직접 그린 SVG 풍경을 object-fit과 aspect-ratio로 자르고 가로형과 세로형을 전환한다.',
    html: '<main><h1>Landscape Studies</h1><section></section><button>비율 바꾸기　4:3</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{font:600 15px system-ui;cursor:pointer;border:0;border-radius:100px;padding:13px 23px;margin-top:4vmin}body{background:#f6f4ec;color:#212c32}main{width:min(88vw,920px);text-align:center}h1{font:italic 7vmin Georgia;letter-spacing:-.05em}section{display:grid;grid-template-columns:repeat(3,1fr);align-items:center;gap:1.5vmin;height:min(39vw,398px)}img{width:100%;object-fit:cover;aspect-ratio:4/3;transition:aspect-ratio .38s;border-radius:1.6vmin}section.portrait img{aspect-ratio:3/4}button{background:#223e40;color:white}',
    js: "const gallery=document.querySelector('section')\nfor(const [sky,far,near,x] of [['#fcc388','#be6953','#612f49',118],['#b8e4df','#459693','#183f54',168],['#d9c1f9','#946eab','#46396a',140]]){\n const image=new Image()\n image.alt='산 너머 해'\n image.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"300\" height=\"200\"><rect width=\"300\" height=\"200\" fill=\"'+sky+'\"/><circle cx=\"'+x+'\" cy=\"66\" r=\"33\" fill=\"#fff4c6\"/><path d=\"M0 144L108 77L170 120L300 44V200H0Z\" fill=\"'+far+'\"/><path d=\"M0 106Q120 174 300 118V200H0Z\" fill=\"'+near+'\"/></svg>')\n gallery.append(image)\n}\ndocument.querySelector('button').onclick=e=>{e.currentTarget.textContent=gallery.classList.toggle('portrait')?'비율 바꾸기　3:4':'비율 바꾸기　4:3'}",
    expected: {
      selector: 'section.portrait',
    },
  },
  {
    slug: 'pen-01mae5m396wcjcygrcbbbv0krc',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/BapoQNj',
    title: '여러 줄 문장을 따라 그려지는 밑줄',
    section: 'text',
    reason:
      '줄이 바뀌는 인라인 텍스트의 배경 그라디언트 크기와 정렬 위치로 밑줄을 그렸다가 지운다.',
    html: '<main><small>TYPE STUDY　 04</small><h1><span>Design in motion<br>makes a story<br>unfold.</span></h1><button>밑줄 그리기</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{font:600 15px system-ui;cursor:pointer;border:0;border-radius:100px;padding:13px 23px;margin-top:4vmin}body{background:#ffe5db;color:#371d39}small{letter-spacing:.22em;font-weight:bold}h1{font:italic 700 min(10vw,11vh) /1.19 Georgia;letter-spacing:-.055em;margin:.5em 0 .2em}span{background:linear-gradient(90deg,#ff5f47,#ff9864) right bottom / 0% .09em no-repeat;box-decoration-break:clone;-webkit-box-decoration-break:clone;transition:background-size .4s}main.mark span,span:hover{background-size:100% .09em;background-position:left bottom}button{color:#fff3f0;background:#381e39}',
    js: "const link=document.querySelector('main')\ndocument.querySelector('button').onclick=e=>{e.currentTarget.textContent=link.classList.toggle('mark')?'밑줄 지우기':'밑줄 그리기'}",
    expected: {
      selector: 'main.mark span',
    },
  },
  {
    slug: 'pen-01mae5m3ykc4tpactv14b0ftfp',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/PorvQXz',
    title: '세 그라디언트로 바꾸는 기하학 포스터',
    section: 'background',
    reason: '단일 요소의 세 배경과 고정 색상 위에서 원의 중심과 사선의 각도·너비를 조정한다.',
    html: '<main><figure></figure><button>구도 바꾸기</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{font:600 15px system-ui;cursor:pointer;border:0;border-radius:100px;padding:13px 23px;margin-top:4vmin}@property --cx{syntax:"<percentage>";inherits:true;initial-value:30%}@property --cy{syntax:"<percentage>";inherits:true;initial-value:28%}@property --turn{syntax:"<angle>";inherits:true;initial-value:30deg}@property --end{syntax:"<percentage>";inherits:true;initial-value:53%}body{background:#efe7d9}main{text-align:center}figure{width:min(76vw,60vh);aspect-ratio:1;margin:0;box-shadow:0 20px 45px #40251d28;background:radial-gradient(circle at var(--cx) var(--cy),#fe602c 0 18%,transparent 18.3%),linear-gradient(var(--turn),transparent 0 36%,#191d25 36.2% var(--end),transparent calc(var(--end) + .3%)),linear-gradient(145deg,transparent 56%,#2953ab 56.3%),#ffdaa0;transition:--cx .4s,--cy .4s,--turn .4s,--end .4s}figure.shift{--cx:68%;--cy:67%;--turn:125deg;--end:63%}button{background:#191d25;color:white}',
    js: "const poster=document.querySelector('figure')\ndocument.querySelector('button').onclick=()=>poster.classList.toggle('shift')",
    expected: {
      selector: 'figure.shift',
    },
  },
  {
    slug: 'pen-01mae5m4kqmkmwkk4m129acj7a',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/MWLQomX',
    title: '배경을 맞춰 글자 안을 비추는 타이포그래피',
    section: 'text',
    reason:
      '화면과 글자에 같은 배경을 정렬하고 반투명 덮개와 글자 외곽선을 사용해 잘라낸 듯한 효과를 재현한다.',
    html: '<h1>WAVE</h1><button>빛의 위치 바꾸기</button>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{font:600 15px system-ui;cursor:pointer;border:0;border-radius:100px;padding:13px 23px;margin-top:4vmin}body{--art:radial-gradient(circle at 28% 52%,#ffde60 0 9%,transparent 24%),radial-gradient(circle at 66% 53%,#87f5ee,transparent 26%),linear-gradient(135deg,#3028c8,#ff5464,#6631b4,#20b4cc);background:black;overflow:hidden}body:before,h1{position:fixed;inset:0;margin:0;background:var(--art) center/145% 130%;transition:background-position .43s}body:before{content:"";filter:brightness(.38)}h1{display:grid;place-items:center;line-height:1;font-family:Arial,sans-serif;font-size:min(29vw,56vh);letter-spacing:-.065em;font-weight:1000;color:transparent;background-clip:text;-webkit-background-clip:text;-webkit-text-stroke:1px #ffffffbd}body.shift:before,body.shift h1{background-position:right bottom}button{position:absolute;bottom:12vh;color:#150e23;background:#fff}',
    js: "const trigger=document.querySelector('button')\ntrigger.onclick=()=>document.body.classList.toggle('shift')",
    expected: {
      selector: 'body.shift h1',
    },
  },
  {
    slug: 'pen-01mae5m5kjtx0153rvttsqjmrm',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/eYrKrKJ',
    title: '망점 크기와 농도를 바꾸는 하프톤 배경',
    section: 'background',
    reason:
      '반복 원형 그라디언트와 명암 레이어를 대비 필터로 합성해 하프톤의 간격과 잉크 농도를 바꾼다.',
    html: '<main><article><strong>DOT<br>LAB</strong></article><button>망점 크기 바꾸기</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{font:600 15px system-ui;cursor:pointer;border:0;border-radius:100px;padding:13px 23px;margin-top:4vmin}body{background:#f5e5d1;color:#141931}main{text-align:center}article{width:min(85vw,83vh);aspect-ratio:1.45;position:relative;overflow:hidden;background:#ffbf3e;isolation:isolate}article:before{content:"";position:absolute;inset:-25%;transform:rotate(-12deg);background:radial-gradient(closest-side,#000,transparent) center / 11px 11px,linear-gradient(125deg,#fff 34%,#777 68%);filter:contrast(20);mix-blend-mode:multiply;transition:background-size .38s}article.large:before{background-size:27px 27px,auto}strong{position:absolute;top:13%;left:9%;font:1000 min(19vw,18vh)/.86 Arial;letter-spacing:-.07em;text-align:left;color:#e93a1b;-webkit-text-stroke:1px #170f18;text-shadow:3px 3px #170f18}button{background:#161220;color:#ffe090}',
    js: "const panel=document.querySelector('article')\ndocument.querySelector('button').onclick=()=>panel.classList.toggle('large')",
    expected: {
      selector: 'article.large',
    },
  },
]
