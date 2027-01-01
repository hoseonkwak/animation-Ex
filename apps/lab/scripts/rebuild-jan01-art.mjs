const base = `
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#14243a;color:#fbfaf5;font:16px system-ui,sans-serif}
main{width:min(88vw,476px);text-align:center;display:grid;justify-items:center;gap:24px}
button{border:1px solid;border-radius:24px;padding:11px 21px;background:transparent;color:inherit;font:inherit;cursor:pointer}
button:focus-visible{outline:3px solid #f3b459;outline-offset:4px}
`
function make(slug, pen, title, section, reason, html, css, start, end, selector, extra = '') {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/' + pen,
    title,
    section,
    reason: 'CSS In Real Life에서 소개한 ' + reason,
    html: '<main>' + html + '<button aria-pressed="false">' + start + '</button></main>',
    css: base + css,
    js: `const stage=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const changed=stage.classList.toggle('active')
 control.textContent=changed?'${end}':'${start}'
 control.setAttribute('aria-pressed',String(changed))
 ${extra}
}`,
    expected: { selector: 'main.active ' + selector },
  }
}
export const examples = [
  make(
    'pen-01mb84rd0qh5j39ysn5sq7k14c',
    'jh3y/pen/KKVjLrx',
    '입체 토스터에서 튀어나오는 빵',
    'graphics',
    'Jhey의 CSS 입체 토스터라는 주제로 원근 투영한 본체와 레버, 구운 빵의 반동을 직접 구성했다.',
    '<section><div><i></i><b></b><em></em><span></span><strong></strong></div></section>',
    `body{background:#f5e6c5;color:#483734}
section{height:260px;width:100%;display:grid;place-items:end center;perspective:680px}
div{width:166px;height:110px;position:relative;transform-style:preserve-3d;transform:rotateX(-19deg) rotateY(-26deg);background:#d75643;box-shadow:0 16px 0 -6px #673937}
i,b,em,span,strong{position:absolute;display:block}
i{inset:0;background:#f77e64;transform:translateZ(34px);border-radius:7px;box-shadow:inset 0 -14px #dd5544}
i:before{content:"";position:absolute;left:20px;top:30px;width:34px;height:34px;border-radius:50%;background:linear-gradient(70deg,#fff4d6 46%,#533730 47% 53%,#fff4d6 54%);box-shadow:2px 3px #96302f;transition:transform .3s}
.active i:before{transform:rotate(120deg)}
b{top:-34px;left:0;width:100%;height:68px;background:#ffae8a;transform:rotateX(90deg)}
b:before{content:"";position:absolute;inset:25px 15px;border-radius:10px;background:#58322c}
em{right:-34px;width:68px;height:100%;background:linear-gradient(#bb4633,#9d3226);transform:rotateY(90deg)}
span{left:31px;bottom:100%;width:104px;height:14px;border-radius:30px 30px 6px 6px;background:#fff5ce;border:6px solid #b16b34}
strong{top:15px;right:-22px;background:#6d3832;width:30px;height:11px;transform:translateZ(36px);border-radius:4px}
.active span{height:92px;background:radial-gradient(ellipse,#c07837,#f6cd79);animation:jump .6s ease-out}
.active strong{animation:lever .4s ease-out}
@keyframes jump{0%,28%{transform:translateY(78px)}65%{transform:translateY(-23px)}100%{transform:none}}
@keyframes lever{40%{top:83px}}`,
    '빵 굽기',
    '빵 다시 넣기',
    'section span',
  ),
  make(
    'pen-01mb84rdf3s1vybzgw8628x5et',
    'michellebarker/pen/WNXRYLp',
    '고정 높이 카드의 넘치는 본문을 안에서 스크롤하기',
    'card',
    '명시적인 높이가 내용 확장을 막는 사례에 근거해 같은 카드의 넘침과 내부 스크롤을 비교한다.',
    '<section><article tabindex="0"><b>바닷가 기록</b><br>01 해 뜨기 전의 모래<br>02 멀리 보이는 등대<br>03 고요한 물결<br>04 조개가 쌓인 언덕<br>05 갈매기의 그림자<br>06 붉어진 하늘</article></section><output>overflow: visible</output>',
    `body{background:#eef3f4;color:#1b3a51}section{height:226px;width:min(98%,270px);border:2px dashed #d59770;border-radius:12px}
article{height:130px;aspect-ratio:2/1;width:100%;line-height:28px;text-align:left;border-radius:10px;padding:12px 18px;background:#9adfd2}
.active article{overflow:auto;scrollbar-gutter:stable;background:#a6dcff;outline:2px solid #32618a}
output{font:15px monospace}`,
    '카드 안에서 스크롤',
    '넘친 내용 보기',
    'article',
    `const card=stage.querySelector('article')
card.scrollTop=changed?card.scrollHeight:0
stage.querySelector('output').textContent=changed?'overflow: auto':'overflow: visible'`,
  ),
  make(
    'pen-01mb84renh3xzknvqms015j8y2',
    'michellebarker/pen/eYJPoxg',
    '반복 방사형 그라디언트의 동심원 간격 조절',
    'background',
    '반복 방사형 그라디언트의 색상 경계를 세 개씩 묶어 간격을 조절한다.',
    '<div></div><output>반복 주기 36px</output>',
    `div{width:min(100%,410px);height:min(50vh,260px);border-radius:14px;--s:12px;background:repeating-radial-gradient(circle at center,#ffbd6b 0 var(--s),#db5960 var(--s) calc(2 * var(--s)),#32315d calc(2 * var(--s)) calc(3 * var(--s)))}
.active div{--s:25px}output{font:15px monospace}`,
    '띠 폭 늘리기',
    '띠 폭 줄이기',
    'div',
    `stage.querySelector('output').textContent=changed?'반복 주기 75px':'반복 주기 36px'`,
  ),
  make(
    'pen-01mb84rf0ak0x0pv1yxvfz8rxk',
    'michellebarker/pen/PoNYwvY',
    '잘린 도형의 그림자를 부모 필터로 살리기',
    'graphics',
    '클리핑된 요소의 그림자 소실과 부모에 적용한 drop-shadow 효과를 비교한다.',
    '<div><article>TRAIL<br>07</article></div><output>자식 · box-shadow</output>',
    `body{background:#f2e1c9;color:#192c44}div{width:min(80%,236px);margin-bottom:10px}
article{padding:28px 10px;background:linear-gradient(135deg,#ee6752 50%,#ce4a44 50%);color:#fff6e5;font:800 28px system-ui;letter-spacing:4px;clip-path:polygon(0 0,74% 0,100% 50%,74% 100%,0 100%,15% 50%);box-shadow:10px 14px 5px #49312988}
.active div{filter:drop-shadow(10px 14px 5px #49312988)}
output{font:15px monospace}`,
    '부모에 그림자 적용',
    '자식의 그림자만 보기',
    'article',
    `stage.querySelector('output').textContent=changed?'부모 · drop-shadow':'자식 · box-shadow'`,
  ),
  make(
    'pen-01mb84rga903a7tv30awv3fcsc',
    'michellebarker/pen/gOYqmJQ',
    '사진과 메모를 겹쳐 꾸미는 스크랩북 그리드',
    'gallery',
    '스크랩북의 격자선과 겹침 기법을 새로 그린 산과 바다 풍경에 적용한다.',
    '<section><figure>01</figure><figure>02</figure><aside>여름 수첩<br>바다와 산</aside></section>',
    `section{display:grid;width:100%;grid-template-columns:repeat(12,1fr);grid-template-rows:repeat(8,32px);background:#eee4cc;padding:13px;border-radius:5px}
figure{margin:0;border:7px solid white;box-shadow:0 3px 10px #34281a42;padding:5px;text-align:left;font:bold 14px monospace;color:white}
figure:first-child{grid-area:1/1/6/7;background:radial-gradient(circle at 70% 27%,#ffe197 0 10%,transparent 11%),linear-gradient(#4893aa 58%,#28527a 58% 80%,#87d8cf 80%)}
figure:nth-child(2){grid-area:1/7/6/13;background:linear-gradient(37deg,#317471 45%,transparent 45%),linear-gradient(-40deg,#1c4852 50%,#f2986b 50%)}
aside{grid-area:6/1/9/13;background:#ffcc7d;color:#543d35;font:600 15px/1.6 system-ui;display:grid;place-items:center;box-shadow:0 2px 6px #44231044}
.active figure:first-child{grid-area:1/1/6/9;transform:rotate(-4deg)}
.active figure:nth-child(2){grid-area:4/6/9/13;transform:rotate(3deg)}
.active aside{grid-area:5/2/8/7;transform:rotate(-8deg)}`,
    '격자선 겹치기',
    '나란히 배치',
    'aside',
  ),
]
