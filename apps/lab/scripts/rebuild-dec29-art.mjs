const base = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#152033;color:#fffbef;font:16px system-ui,sans-serif}main{width:min(88vw,540px);display:grid;justify-items:center;grid-template-columns:minmax(0,1fr);gap:20px}button{font:inherit;color:inherit;border:1px solid;border-radius:30px;background:none;padding:10px 20px;cursor:pointer}button:focus-visible{outline:3px solid #f68d5a;outline-offset:3px}`
function toggle(name, back) {
  return `const page=document.querySelector('main'),button=document.querySelector('button')
button.onclick=()=>{
 const changed=page.classList.toggle('changed')
 button.textContent=changed?'${back}':'${name}'
}`
}
const cards = '<div><span>A</span><span>B</span><span>C</span></div>'

export const examples = [
  {
    slug: 'pen-01mb0dz47ycsh910njb111k9a0',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/OJgvrVN',
    title: '본문 블록의 종류에 맞춰 세로 간격 조절하기',
    section: 'text',
    reason:
      'CSS In Real Life에서 설명한 :is() 선택자와 화면 폭별 간격 변수를 조합해 제목, 인용문, 단락 사이의 리듬을 비교한다.',
    html: '<main><article><small>FIELD NOTES · 08</small><h2>바닷가의 아침</h2><p>모래 위에 작은 발자국이 이어진다.</p><blockquote>파도가 물러간 자리에 남은 흔적.</blockquote><p>갈매기 한 마리가 바람을 타고 오른다.</p></article><button>블록별 여백 적용</button></main>',
    css:
      base +
      `body{background:#1b4640}article{width:min(100%,420px);padding:clamp(14px,4vw,28px);background:#faf3d8;color:#193b34;border-radius:5px;--gap:15px}article>*{margin:0;transition:margin .3s}article>*+*{margin-top:6px}blockquote{border-left:5px solid #ed8559;padding:10px;background:#ffdfaf}small{letter-spacing:.15em}.changed :is(h2,p,blockquote){margin-top:var(--gap)}.changed :is(blockquote,blockquote+p){margin-top:calc(2 * var(--gap))}@media(min-width:640px){article{--gap:22px}}`,
    js: toggle('블록별 여백 적용', '일정한 간격으로'),
    expected: { selector: '.changed blockquote' },
  },
  {
    slug: 'pen-01mb0dz4sg5bywsh0mphq853pw',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/QWvzzVM',
    title: '그라디언트 글자로 풍경을 잘라내는 반복 마스크',
    section: 'image',
    reason:
      'CSS In Real Life에서 소개한 제목의 투명도와 반복 마스크 효과를 Firefox 전용 element() 대신 SVG 패턴과 마스크로 구성한다.',
    html: `<main><svg role="img" aria-label="파도 무늬를 글자 모양으로 잘라낸 그림" viewBox="0 0 400 240"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#444"/></linearGradient><pattern id="words" width="400" height="80" patternUnits="userSpaceOnUse"><text x="200" y="68" text-anchor="middle" fill="url(#fade)" font-size="84" font-family="sans-serif" font-weight="900" textLength="370" lengthAdjust="spacingAndGlyphs">TIDES</text></pattern><mask id="letters"><rect width="400" height="240" fill="url(#words)"/></mask></defs><g><rect width="400" height="240" fill="#ffab85"/><circle cx="280" cy="83" r="57" fill="#fff7ae"/><path d="M0 98Q90 50 200 110T400 108V240H0Z" fill="#83ecce"/><path d="M0 139Q100 189 200 146T400 153V240H0Z" fill="#369eee"/><path d="M0 200Q110 163 200 200T400 180V240H0Z" fill="#7758d9"/></g></svg><button>글자로 잘라내기</button></main>`,
    css:
      base +
      'body{background:#211e37}svg{width:100%;border-radius:14px}.changed g{mask:url(#letters)}',
    js: toggle('글자로 잘라내기', '풍경 전체 보기'),
    expected: { selector: '.changed svg g' },
  },
  {
    slug: 'pen-01mb0dz5ah46kfbxn06ytewbv3',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/KKmZmVx',
    title: '화면이 좁아질 때 열 너비와 여백이 줄어드는 방식 비교',
    section: 'card',
    reason:
      'CSS In Real Life의 고정 격자와 유연한 격자 비교를 바탕으로 같은 폭에서 칸을 줄이는 방식과 칸 사이를 좁히는 방식을 나란히 보여준다.',
    html:
      '<main><section><strong>칸 너비 줄이기</strong>' +
      cards +
      '<strong>칸 사이 줄이기</strong>' +
      cards +
      '</section><button>화면 폭 좁히기</button></main>',
    css:
      base +
      `body{background:#ede6dc;color:#272639}section{width:100%;transition:width .32s;display:grid;gap:12px;container-type:inline-size}.changed section{width:68%}div{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(20px,8vw,50px);background:#d6ccbe;padding:6px;border-radius:10px}div:last-child{grid-template-columns:repeat(3,min(17vw,104px,30cqw));gap:0;justify-content:space-between}span{display:grid;place-items:center;height:78px;background:#e68a54;border-radius:6px;font-weight:bold}div:last-child span{background:#7ec3af}`,
    js: toggle('화면 폭 좁히기', '화면 폭 넓히기'),
    expected: { selector: '.changed div:last-child' },
  },
  {
    slug: 'pen-01mb0dz5vkg9p8dvdzjng6eb93',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/MWpYRLd',
    title: '꼭짓점 수와 반지름으로 그리는 SVG 정다각형',
    section: 'graphics',
    reason:
      'CSS In Real Life의 SVG 다각형 설명에 맞춰 꼭짓점 수, 중심, 반지름으로 좌표를 다시 계산해 꼭짓점 표시까지 갱신한다.',
    html: '<main><svg role="img" aria-label="정다각형과 꼭짓점" viewBox="0 0 320 220"><polygon fill="#87dfbf" stroke="#fff1ba" stroke-width="2"/><g fill="#f78f66"/></svg><label>반지름 <input type="range" min="42" max="96" value="91"></label><button>꼭짓점 추가 · 현재 3개</button></main>',
    css:
      base +
      'svg{width:min(100%,60vh);background:radial-gradient(#65718e 1px,transparent 1px) center/20px 20px}input{vertical-align:middle;accent-color:#87dfbf;width:min(52vw,220px)}',
    js: `const polygon=document.querySelector('polygon'),dots=document.querySelector('g'),size=document.querySelector('input'),button=document.querySelector('button')
let count=3
function draw(){
 const r=Number(size.value)
 dots.replaceChildren()
 const points=Array.from({length:count},(_,i)=>{
 const angle=i*2*Math.PI/count,x=160+Math.sin(angle)*r,y=110-Math.cos(angle)*r
 const dot=document.createElementNS(polygon.namespaceURI,'circle')
 dot.setAttribute('cx',x)
 dot.setAttribute('cy',y)
 dot.setAttribute('r',5)
 dots.append(dot)
 return x+','+y
 })
 polygon.setAttribute('points',points.join(' '))
 button.textContent=(count===10?'삼각형으로':'꼭짓점 추가')+' · 현재 '+count+'개'
}
button.onclick=()=>{count=count===10?3:count+1;draw()}
size.oninput=draw
draw()`,
    expected: { selector: 'g circle:nth-child(4)' },
  },
  {
    slug: 'pen-01mb0dz6j9qs8h24b01yf5tz44',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/mdRZjdR',
    title: '라디오 선택으로 포스터의 클리핑 모양 바꾸기',
    section: 'form',
    reason:
      'CSS In Real Life의 라디오 선택에 따라 세 가지 clip-path를 적용하는 데모를 자체 그라디언트 포스터와 CSS 변수로 재구성한다.',
    html: '<main><div aria-hidden="true"></div><fieldset><legend>포스터 모양</legend><label><input type="radio" name="shape" checked>원</label><label><input type="radio" name="shape">마름모</label><label><input type="radio" name="shape">별</label></fieldset><button>다음 모양</button></main>',
    css:
      base +
      `body{background:#261935}div{width:min(80vw,48vh,330px);aspect-ratio:1;background:radial-gradient(circle at 42% 32%,#fff785 0 14%,transparent 14.3%),repeating-radial-gradient(circle at 85% 94%,#714cff 0 23px,#ff856c 24px 44px,#ecb2eb 45px 62px);clip-path:var(--shape,circle(49%))}fieldset{display:flex;gap:12px;border:0;margin:0;padding:0}legend{position:absolute;clip-path:inset(100%)}input{accent-color:#ff856c}`,
    js: `const inputs=[...document.querySelectorAll('input')],poster=document.querySelector('div')
const cuts=['circle(49%)','polygon(50% 0,100% 50%,50% 100%,0 50%)','polygon(50% 0,62% 34%,100% 38%,70% 62%,81% 100%,50% 77%,19% 100%,30% 62%,0 38%,38% 34%)']
function update(){
 poster.style.setProperty('--shape',cuts[inputs.findIndex(input=>input.checked)])
}
inputs.forEach(input=>input.onchange=update)
document.querySelector('button').onclick=()=>{
 inputs[(inputs.findIndex(input=>input.checked)+1)%inputs.length].click()
}`,
    expected: { selector: 'label:nth-of-type(2) input:checked' },
  },
]
