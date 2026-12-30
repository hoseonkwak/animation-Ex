const base =
  '*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;background:#163059;color:white;font:16px system-ui,sans-serif}main{width:min(88vw,490px);display:grid;justify-items:center;gap:20px;grid-template-columns:minmax(0,1fr)}button{font:inherit;cursor:pointer;color:inherit;border:1px solid;border-radius:26px;background:none;padding:10px 20px}button:focus-visible{outline:3px solid #ffa173;outline-offset:3px}'
function action(first, second, extra = '') {
  return `const stage=document.querySelector('main'),button=document.querySelector('button')
button.onclick=()=>{
 const on=stage.classList.toggle('active')
 button.textContent=on?'${second}':'${first}'
 ${extra}
}`
}
const origin = 'https://codepen.io/michellebarker/pen/'
export const examples = [
  {
    slug: 'pen-01mb2yzesgf9gr9s945tv49nc2',
    canonicalUrl: origin + 'YzGEJoX',
    title: '접힌 종이 눈송이에 마스크로 구멍 뚫기',
    section: 'graphics',
    reason:
      'CSS In Real Life의 종이 눈송이 글을 참고해 바깥 테두리는 clip-path로 자르고 안쪽 구멍은 반복되는 마스크로 뚫는다. 명암은 원뿔형 그라디언트로 표현한다.',
    html: '<main><div><i></i></div><button>종이 오려내기</button></main>',
    css:
      base +
      `body{background:linear-gradient(135deg,#9c355c,#362247)}div{filter:drop-shadow(4px 10px 6px #220d2966)}i{display:block;width:min(66vw,42vh,290px);aspect-ratio:1;background:repeating-conic-gradient(#f6d2de,#fff 30deg,#e3becd 30deg,#fff9ed 60deg);clip-path:polygon(50% 0,62% 29%,93% 25%,76% 50%,93% 75%,62% 71%,50% 100%,38% 71%,7% 75%,24% 50%,7% 25%,38% 29%);transition:transform .35s}.active i{mask:radial-gradient(circle,transparent 33%,black 34%) center/16% 16%;transform:rotate(30deg)}`,
    js: action('종이 오려내기', '구멍 메우기'),
    expected: { selector: '.active i' },
  },
  {
    slug: 'pen-01mb2yzfh5pvx3nhfsd9k942ca',
    canonicalUrl: origin + 'LYxZJZp',
    title: 'CSS 변수로 가상 요소의 수위 조절하기',
    section: 'graphics',
    reason:
      'CSS In Real Life가 설명한 style.setProperty로 부모 요소에 높이 변수를 지정하고 ::before가 이 값을 상속하도록 구성했다.',
    html: '<main><div><output>26%</output></div><button>수위 높이기</button></main>',
    css:
      base +
      `body{background:#172f32}div{position:relative;width:154px;height:min(45vh,265px);border:3px solid #b1f5e8;border-radius:22px;overflow:hidden;display:grid;place-items:center;font-size:32px;font-weight:700}div:before{content:"";position:absolute;bottom:0;left:0;right:0;height:var(--level,26%);background:repeating-linear-gradient(to top,transparent 0 20px,#c6fffe60 20px 22px),#167679;transition:height .3s}output{position:relative}`,
    js: action(
      '수위 높이기',
      '수위 낮추기',
      `const level=on?'83%':'26%'
document.querySelector('div').style.setProperty('--level',level)
document.querySelector('output').textContent=level`,
    ),
    expected: { selector: '.active output' },
  },
  {
    slug: 'pen-01mb2yzg2ybn1e18ha7x4pcpjr',
    canonicalUrl: origin + 'VwKdONM',
    title: '손잡이를 끌어 여섯 갈래 눈 결정 다듬기',
    section: 'graphics',
    reason:
      'CSS In Real Life의 Draggable 소개에서 설명한 손잡이와 다각형 좌표의 연동을 외부 라이브러리 없이 포인터 이벤트로 재구성했다.',
    html:
      '<main><div>' +
      Array.from({ length: 6 }, (_, i) => '<i style="--turn:' + i * 60 + 'deg"></i>').join('') +
      '<span aria-hidden="true"></span></div><button>가지 넓히기</button><small>노란 점을 좌우로 끌어보세요.</small></main>',
    css:
      base +
      `div{width:min(72vw,45vh,310px);aspect-ratio:1;position:relative;--reach:12%}i{position:absolute;inset:0;background:linear-gradient(#9be6ec,white 50%);transform:rotate(var(--turn));clip-path:polygon(50% 0,54% 18%,calc(50% + var(--reach)) 15%,54% 29%,54% 41%,50% 54%,46% 41%,46% 29%,calc(50% - var(--reach)) 15%,46% 18%)}span{position:absolute;left:calc(50% + var(--reach));top:15%;width:24px;height:24px;border:3px solid white;border-radius:50%;background:#ffae31;transform:translate(-50%,-50%);cursor:ew-resize;touch-action:none}`,
    js: `const box=document.querySelector('div'),knob=document.querySelector('span'),button=document.querySelector('button')
function resize(value){
 box.style.setProperty('--reach',value+'%')
 box.classList.toggle('wide',value>16)
 button.textContent=value>16?'가지 좁히기':'가지 넓히기'
}
knob.onpointerdown=e=>knob.setPointerCapture(e.pointerId)
knob.onpointermove=e=>{
 if(!knob.hasPointerCapture(e.pointerId))return
 const b=box.getBoundingClientRect()
 resize(Math.max(7,Math.min(25,(e.clientX-b.left)*100/b.width-50)))
}
button.onclick=()=>resize(box.classList.contains('wide')?12:24)`,
    expected: { selector: '.wide span' },
  },
  {
    slug: 'pen-01mb2yzgtdqrpwpe38fv1ccdpq',
    canonicalUrl: origin + 'ZEBOZdj',
    title: '절대 위치 배지의 기준이 되는 부모 바꾸기',
    section: 'card',
    reason:
      'CSS In Real Life의 위치 기준 설명대로 같은 top 100%와 left 0을 유지하고 내부 카드의 relative 여부만 바꾸어 비교한다.',
    html: '<main><article>바깥 영역 · relative<div>안쪽 카드 · static<b>배지</b></div></article><button>안쪽 카드 기준으로</button></main>',
    css:
      base +
      `body{background:#2e2538}article{position:relative;background:#7a658b;width:100%;padding:18px 22px 72px;border-radius:14px;margin-bottom:42px}div{border-radius:9px;margin:14px 0 0 12%;padding:20px;background:#ffd7a2;color:#312334}b{position:absolute;top:100%;left:0;background:#ea6053;color:white;padding:8px 20px;border-radius:24px}.active div{position:relative}`,
    js: action(
      '안쪽 카드 기준으로',
      '바깥 영역 기준으로',
      `document.querySelector('div').firstChild.nodeValue='안쪽 카드 · '+(on?'relative':'static')`,
    ),
    expected: { selector: '.active div b' },
  },
  {
    slug: 'pen-01mb2yzhc6yx6kkdcwqsenwaw4',
    canonicalUrl: origin + 'dyMQYYz',
    title: '스크롤로 수심을 바꾸며 지나가는 입체 물고기',
    section: 'graphics',
    reason:
      'CSS In Real Life의 2020년 회고에 소개된 입체 스크롤 기법을 무음 수중 장면으로 재구성했다. 직접 만든 물고기에 서로 다른 깊이를 적용한다.',
    html:
      '<main><div tabindex="0" aria-label="수심 스크롤"><section>' +
      Array.from(
        { length: 8 },
        (_, i) =>
          '<i style="left:' +
          (10 + ((i * 23) % 73)) +
          '%;top:' +
          (10 + ((i * 31) % 75)) +
          '%;--z:' +
          -i * 34 +
          'px;--tone:' +
          (i % 2 ? '#ffad82' : '#a1ece0') +
          '"></i>',
      ).join('') +
      '</section></div><button>깊이 잠수하기</button></main>',
    css:
      base +
      `body{background:#061927}div{width:100%;height:min(48vh,300px);background:linear-gradient(#196d79,#0d2645);border-radius:20px;overflow:auto;--d:0px}div:after{content:"";display:block;height:480px}section{position:sticky;top:0;height:100%;perspective:420px;overflow:hidden}i{position:absolute;width:65px;height:28px;background:radial-gradient(circle at 78% 43%,#0d2645 2px,transparent 3px),var(--tone);border-radius:50%;transform:translateZ(calc(var(--z) + var(--d))) rotate(-10deg)}i:before{content:"";position:absolute;right:92%;inset-block:0;width:18px;background:var(--tone);clip-path:polygon(0 0,100% 50%,0 100%)}`,
    js: `const sea=document.querySelector('div'),button=document.querySelector('button')
sea.onscroll=()=>{
 sea.style.setProperty('--d',sea.scrollTop*.55+'px')
 sea.classList.toggle('deep',sea.scrollTop>240)
 button.textContent=sea.scrollTop>240?'수면으로 돌아가기':'깊이 잠수하기'
}
button.onclick=()=>{sea.scrollTop=sea.scrollTop>240?0:480}`,
    expected: { selector: '.deep section' },
  },
]
