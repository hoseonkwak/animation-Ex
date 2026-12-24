const reset =
  '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif}button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}button:focus-visible{outline:3px solid currentColor;outline-offset:7px}'

export const examples = [
  {
    slug: 'pen-01makexmv8224eeqh9ehsz6p57',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/jOmNbgW',
    title: '호버가 가능한 기기에서만 펼쳐지는 관측 카드',
    section: 'card',
    reason:
      'CSS In Real Life의 hover 미디어 쿼리 설명을 바탕으로 마우스 접근 때만 미리 펼치고 터치나 키보드로도 펼침 상태를 고정한다.',
    html: '<main><small></small><button aria-pressed="false"><b>18°</b><span>서쪽 해안</span><i></i><strong>일몰 18:42 · 파고 1.2m</strong></button><p>눌러서 고정</p></main>',
    css:
      reset +
      `body{background:#ede3d3;color:#233438}main{text-align:center}button{display:grid;position:relative;isolation:isolate;width:min(76vw,365px);height:min(51vh,330px);margin:18px auto;overflow:hidden;text-align:left;align-content:start;padding:25px;border-radius:28px;background:#fead70}b{font:700 clamp(48px,10vw,84px)/1 system-ui}span{padding-top:6px;font-weight:bold}i{position:absolute;inset:0;z-index:-1;background:radial-gradient(circle at 74% 43%,#fff6cc 17%,transparent 17.5%),linear-gradient(#f79b65,#ffdc86);transition:translate .5s}i:before,i:after{position:absolute;content:"";width:150%;height:90%;border-radius:50%;background:#167b81;top:56%;left:-12%;rotate:-9deg}i:after{background:#123f53;left:-55%;top:66%;rotate:12deg}strong{position:absolute;inset:auto 0 0;background:#fffbe9;padding:22px;text-align:center;translate:0 100%;transition:translate .4s}button[aria-pressed=true] strong,button:focus-visible strong{translate:0}button[aria-pressed=true] i{translate:0 -12%}button[aria-pressed=true]{box-shadow:0 0 0 5px #123f53}p{font-size:14px}@media(hover:hover) and (pointer:fine){button:hover strong{translate:0}button:hover i{translate:0 -12%}}`,
    js: `const b=document.querySelector('button'),input=matchMedia('(hover:hover) and (pointer:fine)')
function show(){document.querySelector('small').textContent=input.matches?'마우스로 미리보기':'터치로 펼치기'}
input.addEventListener('change',show)
show()
b.onclick=()=>{const pin=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(pin));document.querySelector('p').textContent=pin?'고정됨 · 눌러서 해제':'눌러서 고정'}`,
    expected: { selector: 'button[aria-pressed=true] strong' },
  },
  {
    slug: 'pen-01makexn9r1eragyyd6ycyge0x',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/MWJajOb',
    title: '가상 요소로 그린 밑줄이 아래로 내려가는 효과',
    section: 'text',
    reason:
      'CSS In Real Life에서 설명한 링크 밑줄의 아래쪽 이동을 가상 요소로 구현한다. 클릭하면 선택한 단어에 두 번째 선이 나타난다.',
    html: '<main><small>INDEX / 03</small><div><button>Form</button><button>Space</button><button>Light</button></div><output>단어를 선택하세요</output></main>',
    css:
      reset +
      `body{background:#faf7ee;color:#27203a}main{text-align:center}small{letter-spacing:.32em}div{display:flex;gap:.55em;margin:.8em 0 1em;font:italic 600 min(10vw,12vh,102px)/1.1 Georgia,serif}button{position:relative;transition:color .35s}button:after,button:before{content:"";position:absolute;bottom:.02em;left:0;width:100%;height:max(.055em,3px);background:#ff724e;transition:transform .38s cubic-bezier(.2,.8,.25,1)}button:before{transform:scaleX(0);background:#6544ce}button:is(:hover,:focus-visible,[aria-pressed=true]):after{transform:translateY(.16em)}button[aria-pressed=true]{color:#6544ce}button[aria-pressed=true]:before{transform:scaleX(1)}output{font-size:15px}`,
    js: `const list=document.querySelectorAll('button')
list.forEach((b,i)=>b.onclick=()=>{list.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.querySelector('output').textContent='0'+(i+1)+' / '+['형태','공간','빛'][i]})`,
    expected: { selector: 'button:first-child[aria-pressed=true]' },
  },
  {
    slug: 'pen-01makexnm8mmdasp0ehjdjztc3',
    canonicalUrl: 'https://codepen.io/cobra_winfrey/pen/mdJWzXQ',
    title: '입체로 기울인 타원 경로를 따라 도는 빛의 띠',
    section: 'graphics',
    reason:
      'CSS In Real Life가 소개한 Adam Kuhn의 Motion Path와 3D 변환 결합을 독립적인 궤도 장면으로 표현한다. 경사각을 전환해 경로의 투영 변화를 비교한다.',
    html: '<main><div><section></section></div><button>위에서 보기</button></main>',
    css:
      reset +
      `body{background:radial-gradient(ellipse at center,#232652,#080820 70%);color:#e3eaff}main{text-align:center}div{perspective:760px;width:min(60vw,60vh,500px);aspect-ratio:1;margin:auto}section{position:relative;height:100%;transform:rotateZ(-23deg) rotateX(57deg);transform-style:preserve-3d;transition:transform .75s ease}section.flat{transform:rotateZ(0deg) rotateX(0deg)}section:after{content:"";position:absolute;inset:12% 4%;border-radius:50%;border:1px solid #848cec88}i{position:absolute;top:0;left:0;width:4%;height:15%;border-radius:60%;background:linear-gradient(90deg,#ffe0ff,hsl(var(--h) 89% 62%));box-shadow:0 0 14px hsl(var(--h) 90% 60% / .38);offset-path:ellipse(46% 38% at 50% 50%);animation:orbit 8s linear var(--delay) infinite;transform:rotateX(var(--tilt)) translateZ(13px)}@keyframes orbit{to{offset-distance:100%}}button{border-radius:30px;border:1px solid #bdbef5;padding:12px 24px;margin-top:20px;background:#30336d}`,
    js: `const orbit=document.querySelector('section'),b=document.querySelector('button')
for(let i=0;i<48;i++){const tile=document.createElement('i');tile.style.setProperty('--delay',-8*i/48+'s');tile.style.setProperty('--h',177+139*i/48);tile.style.setProperty('--tilt',60*Math.sin(i*Math.PI/12)+'deg');orbit.append(tile)}
b.onclick=()=>{b.textContent=orbit.classList.toggle('flat')?'비스듬히 보기':'위에서 보기'}`,
    expected: { selector: 'section.flat i:nth-child(24)' },
  },
  {
    slug: 'pen-01makexp2a7vxezkwn6yn50dh3',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/JjGNdNY',
    title: '서브그리드로 연결한 ㄱ자와 ㄴ자 카드 함께 강조하기',
    section: 'card',
    reason:
      'CSS In Real Life의 비정형 링크 설명에 따라 부모 그리드의 셀을 공유하는 두 그룹을 맞물렸다. 각 셀의 호버와 포커스가 같은 그룹 전체에 전달된다.',
    html: '<main><div><button aria-label="바다"><span>Sea</span><span>01</span><span>≈</span></button><button aria-label="숲"><span>✳</span><span>02</span><span>Wood</span></button></div><output>타일을 누르면 한 그룹이 선택됩니다</output></main>',
    css:
      reset +
      `body{background:#172932;color:#eef5df}div{display:grid;grid-template:1.2fr 1fr/1.2fr 1fr 1.2fr;gap:8px;width:min(85vw,90vh,630px);aspect-ratio:1.5}button{display:grid;grid-template:subgrid/subgrid;grid-row:1/3;pointer-events:none;grid-column:1/3;--color:#8edce6}button+button{grid-column:2/4;--color:#dac9ff}span{border-radius:13%;background:var(--color);pointer-events:auto;display:grid;place-items:center;font:700 min(8vw,8vh,60px)/1 Georgia;color:#142832;transition:transform .34s,background .34s,border-radius .34s}button+button span:first-child{grid-column:2}button:is(:hover,:focus-visible) span{transform:scale(.91);border-radius:30%}button[aria-pressed=true] span{background:#ffcf65;transform:scale(.93) rotate(-4deg)}output{display:block;text-align:center;margin-top:24px;font-size:14px}`,
    js: `const groups=document.querySelectorAll('button')
groups.forEach(g=>g.onclick=()=>{groups.forEach(el=>el.setAttribute('aria-pressed',String(el===g)));document.querySelector('output').textContent=g.getAttribute('aria-label')+' 그룹 · 3칸 선택'})`,
    expected: { selector: 'button:first-child[aria-pressed=true] span:nth-child(3)' },
  },
]
