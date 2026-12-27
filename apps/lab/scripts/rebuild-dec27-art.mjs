const base =
  '*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;background:#152433;color:#fbf9ef;font:16px system-ui,sans-serif}main{display:grid;justify-items:center;gap:18px;width:min(89vw,610px)}button{padding:12px 19px;font:inherit;cursor:pointer;border-radius:30px;border:1px solid currentColor;color:inherit;background:transparent}button:focus-visible{outline:3px solid #ec9556;outline-offset:3px}'

export const examples = [
  {
    slug: 'pen-01mav5673jbesgrtbeh9w3ckw4',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/RwvQNgx',
    title: '창 너비에 맞춰 커지는 빗방울 마스크와 반사광',
    section: 'background',
    reason:
      'CSS In Real Life에서 설명한 뷰포트 단위의 빗방울 무늬를 그라디언트 마스크로 자르고 반사광이 경계에서 잘리는 모습을 비교한다.',
    html: '<main><section aria-label="빗방울 무늬"></section><button aria-pressed="false">반사광 끄기</button></main>',
    css:
      base +
      'body{background:#0c3546}section{width:100%;height:min(55vh,380px);background:linear-gradient(135deg,#225675,#6ed4d4);border-radius:24px;display:grid;grid-template-columns:repeat(6,1fr);overflow:hidden;align-content:space-evenly;justify-items:center}i{position:relative;width:min(8vw,56px,8vh);aspect-ratio:1;transform:rotate(-45deg);border-radius:65% 0 65% 65%;background:radial-gradient(circle at 24% 70%,#80fbff,#199fc6 52%,#02508d);box-shadow:-3px 4px 5px #00336677}i:nth-child(even){translate:0 20%}i:after{content:"";position:absolute;inset:-8%;mask-image:radial-gradient(circle,#000 58%,transparent 60%);background:radial-gradient(ellipse 32% 12% at 50% 16%,white,transparent),radial-gradient(circle at 26% 31%,white 4%,transparent 6%),radial-gradient(ellipse 26% 14% at 50% 79%,#d4ffff,transparent);transition:opacity .3s}.matte i:after{opacity:0}',
    js: `const pane=document.querySelector('section'),toggle=document.querySelector('button')
for(let i=0;i<24;i++)pane.append(document.createElement('i'))
toggle.onclick=()=>{
 const off=pane.classList.toggle('matte')
 toggle.setAttribute('aria-pressed',String(off))
 toggle.textContent=off?'반사광 켜기':'반사광 끄기'
}`,
    expected: { selector: 'section.matte i:nth-child(24)' },
  },
  {
    slug: 'pen-01mav567kmbxa1ste2ceea0mp7',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/RwvZExm',
    title: '삼각함수로 배열하는 원형 그라디언트 꽃잎',
    section: 'graphics',
    reason:
      'CSS In Real Life에서 반지름과 작은 원의 개수를 바꿔 만든 꽃 모양을 CSS sin과 cos로 계산해 서로 다른 두 배열을 비교한다.',
    html: '<main><section aria-label="꽃잎 배열"></section><button>꽃잎 9장으로 바꾸기</button></main>',
    css:
      base +
      'body{background:#371d40}section{width:min(70vw,53vh,370px);aspect-ratio:1;--radius:25%;--size:min(14vw,10.6vh,74px);--count:6}.dense{--radius:32%;--size:min(10vw,7.57vh,53px);--count:9}',
    js: `const flower=document.querySelector('section'),button=document.querySelector('button')
function draw(count){
 const layers=['radial-gradient(circle,#ffec9a 0 14%,transparent 14.5%)']
 for(let i=0;i<count;i++){
  const angle='calc(1turn * '+i+' / var(--count))'
  const x='calc(50% + var(--radius) * cos('+angle+'))'
  const y='calc(50% + var(--radius) * sin('+angle+'))'
  layers.push('radial-gradient(circle var(--size) at '+x+' '+y+',#ffba6c,#ff6586aa 96%,transparent 100%)')
 }
 flower.style.backgroundImage=layers.join(',')
}
button.onclick=()=>{
 const dense=flower.classList.toggle('dense')
 draw(dense?9:6)
 button.textContent=dense?'꽃잎 6장으로 바꾸기':'꽃잎 9장으로 바꾸기'
}
draw(6)`,
    expected: { selector: 'section.dense' },
  },
  {
    slug: 'pen-01mav5683sp50zamw0379m4vag',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/bGzwBWE',
    title: '빛과 그늘을 겹쳐 만드는 직조 격자무늬',
    section: 'background',
    reason:
      'CSS In Real Life에서 설명한 여러 투명 그라디언트의 직조 효과를 재구성하고 교차점의 위아래 순서를 바꿔 볼 수 있게 했다.',
    html: '<main><section aria-label="교차하는 직조 무늬"></section><button>교차 순서 바꾸기</button></main>',
    css:
      base +
      'body{background:#2f211c}section{width:100%;height:min(56vh,360px);position:relative;border-radius:15px;overflow:hidden;background:#351f1b;--tile:clamp(40px,9vw,72px);--gold:linear-gradient(90deg,transparent 12%,#ad612d 12%,#f7d282 43%,#d07b35 81%,#754223 88%,transparent 88%);--blue:linear-gradient(transparent 12%,#35767a 12%,#a6e1cc 43%,#438887 81%,#184743 88%,transparent 88%);background-image:var(--blue),var(--gold);background-size:var(--tile) var(--tile)}section:after{content:"";position:absolute;inset:0;background:var(--gold) 0 0/var(--tile) var(--tile);mask:conic-gradient(black 25%,transparent 25% 50%,black 50% 75%,transparent 75%) 0 0/calc(2 * var(--tile)) calc(2 * var(--tile))}section.reverse:after{mask-position:var(--tile) 0}',
    js: "document.querySelector('button').onclick=()=>document.querySelector('section').classList.toggle('reverse')",
    expected: { selector: 'section.reverse' },
  },
  {
    slug: 'pen-01mav568m8c7nfceh49gehxkbz',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/XWoGgrX',
    title: '주소 속성으로 외부 링크에만 표시하는 화살표',
    section: 'navigation',
    reason:
      'CSS In Real Life 본문에서 외부 주소를 속성 선택자로 구분하고 아이콘을 붙이는 과정을 설명한다. 예제의 가상 링크는 이동 없이 주소 분류 결과만 보여 준다.',
    html: '<main><section><h2>디자인 자료실</h2><a href="#guide">시작 안내</a><a href="https://example.invalid/type">활자 모음</a><a href="#tools">작업 도구</a><a href="https://example.invalid/color">배색 참고 자료</a><output aria-live="polite">항목을 누르면 주소 유형이 표시됩니다.</output></section><button>외부 링크만 표시하기</button></main>',
    css:
      base +
      'body{background:#ede9de;color:#132f2a}section{background:white;width:min(100%,420px);padding:24px;border-radius:18px}h2{margin:0 0 12px}a{display:block;padding:12px 0;border-top:1px solid #d8ded9;color:inherit;text-decoration:none}a:hover{text-decoration:underline}a[href^="https:"]{color:#0c746b;font-weight:700}a[href^="https:"]::after{content:"↗";display:inline-block;margin-left:6px;transition:transform .2s}a:hover::after{transform:translate(3px,-3px)}.outside a[href^="#"]{display:none}output{display:block;margin-top:12px;font-size:13px;line-height:1.6}',
    js: `const pane=document.querySelector('section'),button=document.querySelector('button')
pane.querySelectorAll('a').forEach(link=>link.onclick=e=>{
 e.preventDefault()
 pane.querySelector('output').textContent=link.textContent+' · '+(link.matches('a[href^="https:"]')?'외부 주소':'문서 내 주소')
})
button.onclick=()=>{button.textContent=pane.classList.toggle('outside')?'전체 표시하기':'외부 링크만 표시하기'}`,
    expected: { selector: 'section.outside a:nth-of-type(2)' },
  },
  {
    slug: 'pen-01mav5690mq5swmr2nmfphfce7',
    canonicalUrl: 'https://codepen.io/web-dot-dev/pen/ZEMzNGj',
    title: '크기를 조절하면 배치가 바뀌는 컨테이너 카드',
    section: 'card',
    reason:
      'CSS In Real Life에 소개된 web.dev 데모처럼 창 크기를 바꾸지 않고 CSS resize와 컨테이너 쿼리로 카드 내부의 배치 변화를 실험한다. 터치 환경에는 너비 전환 버튼을 더했다.',
    html: '<main><section><article><i></i><div><small>STUDIO / 01</small><h2>산책의 기록</h2><p>오른쪽 아래 모서리를 끌어 카드의 너비를 바꿔 보세요.</p></div></article></section><button>너비 전환</button></main>',
    css:
      base +
      'body{background:#271b38}section{width:100%;min-width:min(180px,100%);max-width:100%;resize:horizontal;overflow:auto;container-type:inline-size;border-radius:14px;color:#332141;background:#fcf5ea}article{display:grid;grid-template-columns:36% 1fr;align-items:stretch}i{min-height:118px;background:radial-gradient(circle at 60% 33%,#ffe290 0 22px,transparent 23px),linear-gradient(155deg,transparent 45%,#16615a 46% 67%,#083f44 68%),#ec886f}div{padding:16px}h2{margin:.4em 0;font-size:21px}p{font-size:14px;line-height:1.6;margin:0;word-break:keep-all}@container(max-width:260px){article{grid-template-columns:1fr}}',
    js: `const card=document.querySelector('section')
document.querySelector('button').onclick=()=>{
 const narrow=card.clientWidth>260
 card.style.width=narrow?'220px':'100%'
 card.dataset.size=narrow?'compact':'wide'
}`,
    expected: { selector: 'section[data-size="compact"] article' },
  },
]
