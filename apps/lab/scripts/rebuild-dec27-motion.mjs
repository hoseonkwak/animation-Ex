const base = `
*{box-sizing:border-box}
body{margin:0;display:grid;place-items:center;min-height:100vh;font:16px system-ui,sans-serif;background:#12253a;color:#f0f5fc}
main{width:min(86vw,530px);text-align:center}
button{font:inherit;cursor:pointer;background:transparent;border:1px solid currentColor;border-radius:24px;color:inherit;padding:10px 19px;margin-top:22px}
button:focus-visible{outline:3px solid #e87e55;outline-offset:3px}
`
function example(
  slug,
  id,
  title,
  section,
  reason,
  html,
  css,
  regular,
  alternate,
  selector,
  init = '',
) {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/michellebarker/pen/' + id,
    title,
    section,
    reason: 'CSS In Real Life의 ' + reason,
    html: '<main>' + html + '<button aria-pressed="false">' + regular + '</button></main>',
    css: base + css,
    js: `const stage=document.querySelector('main'), control=document.querySelector('button')
${init}
control.onclick=()=>{
 const changed=stage.classList.toggle('alternate')
 control.textContent=changed?'${alternate}':'${regular}'
 control.setAttribute('aria-pressed', String(changed))
}`,
    expected: { selector: 'main.alternate ' + selector },
  }
}
const path = 'M 12 92 C 68 -58 193 234 258 81 S 41 29 116 126 Q 215 224 258 81'
const textTrack =
  '<div>' +
  [...'CURVE'].map((letter, i) => '<i style="--index:' + i + '">' + letter + '</i>').join('') +
  '</div>'

export const examples = [
  example(
    'pen-01mav55zv2tahg9m29evfr6jm3',
    'RwaygLa',
    '원근을 바꾸며 보는 단일 요소 그라디언트 격자',
    'background',
    '3D 변환 학습 글에 나온 단일 요소와 반복 그라디언트를 사용해 배경 위치를 이동하고 평면과 원근 투영을 비교한다.',
    '<section><div></div></section>',
    `body{background:#180d34}section{perspective:360px;overflow:hidden;border-radius:14px;background:linear-gradient(#28134a,#b53162);height:min(56vh,310px);display:grid;place-items:center}
div{width:100%;height:100%;background:repeating-linear-gradient(90deg,#7cf6ef 0 2px,transparent 2px 36px),repeating-linear-gradient(0deg,#ffdd88 0 2px,transparent 2px 36px);transform:rotateX(56deg) scale(1.4);animation:drift 1.7s linear infinite;transition:transform .38s}
.alternate div{transform:rotateX(0) scale(1)}
@keyframes drift{to{background-position:36px 0,0 36px}}`,
    '평면으로 보기',
    '원근 적용하기',
    'section div',
  ),
  example(
    'pen-01mav560bte4ny5kyvkxwfgpwn',
    'zYvOVjo',
    '경로와 움직이는 기호를 함께 축소하는 반응형 궤도',
    'graphics',
    '반응형 경로 예제처럼 ResizeObserver로 부모의 너비를 읽고 경로와 기호의 크기를 같은 비율로 바꾼다.',
    '<section><div><i>✦</i><i>◆</i><i>●</i></div></section>',
    `body{background:#0b393c;color:#ecf8de}section{margin:auto;width:100%;aspect-ratio:2;transition:width .36s;background:#205b59;border-radius:20px}.alternate section{width:60%}
div{width:500px;height:250px;transform-origin:top left;transform:scale(var(--zoom,0));position:relative}
div:before{content:"";position:absolute;inset:13% 8%;border:2px dashed #94d8bd;border-radius:50%}
i{position:absolute;left:0;top:0;font:54px serif;color:#f9d05b;offset-path:ellipse(42% 37% at center);animation:orbit 7s linear infinite}
i:nth-child(2){animation-delay:-2.33s;color:#fda184}i:last-child{animation-delay:-4.66s;color:#c1ebef}
@keyframes orbit{to{offset-distance:100%}}`,
    '너비를 60%로 줄이기',
    '전체 너비로 복원',
    'section i:nth-child(2)',
    `const frame=document.querySelector('section')
new ResizeObserver(([entry])=>frame.style.setProperty('--zoom',entry.contentRect.width/500)).observe(frame)`,
  ),
  example(
    'pen-01mav560w01n0tre5afrsnqz7e',
    'abOKPyg',
    '같은 곡선 위에서 비교하는 글자별 출발 시차',
    'text',
    '경로 위 글자 배치 글에 나온 지연 없는 이동과 인덱스별 30ms 지연을 두 줄에 나란히 구현하고 시차를 키워 차이를 관찰한다.',
    '<p>동시 출발</p>' + textTrack + '<p>글자별 지연 <output>30ms</output></p>' + textTrack,
    `body{background:#f8eddc;color:#393765}main{width:282px}p{margin:0 0 5px;text-align:left;font-size:14px;font-weight:700}
div{position:relative;height:108px;--step:0ms}div:last-of-type{--step:30ms;color:#ac362c}.alternate div:last-of-type{--step:160ms}
i{position:absolute;inset:0 auto auto 0;font:bold 23px monospace;offset-path:path("M 15 69 Q 141 -36 267 69");offset-distance:calc(6% + var(--index)*7%);animation:arc 1.3s ease-in-out infinite alternate;animation-delay:calc(var(--step)*var(--index))}
@keyframes arc{to{offset-distance:calc(64% + var(--index)*7%)}}`,
    '시차 늘리기',
    '기본 시차로 복원',
    'div:last-of-type i:last-child',
    `control.addEventListener('click',()=>{document.querySelector('output').textContent=stage.classList.contains('alternate')?'30ms':'160ms'})`,
  ),
  example(
    'pen-01mav561ccvbg5mtk6ttbbw97d',
    'povdXRW',
    'SVG 곡선의 궤적을 따라 그리는 CSS 이동 경로',
    'graphics',
    'CSS Motion Path 글에서 같은 좌표로 SVG 선과 CSS 경로를 맞추는 과정을 바탕으로 선의 진행과 화살표 이동을 동기화했다.',
    '<section><svg viewBox="0 0 270 190"><path d="' +
      path +
      '" pathLength="1"/></svg><i></i></section>',
    `body{background:#251537;color:#fbdbea}section{position:relative;width:270px;height:190px;margin:auto}
svg{display:block;width:100%;fill:none;stroke:#fb8c99;stroke-width:4;stroke-linecap:round}
path{stroke-dasharray:1;stroke-dashoffset:1;animation:trace 4s linear infinite}
i{position:absolute;left:0;top:0;offset-path:path("${path}");width:21px;height:19px;clip-path:polygon(0 0,100% 50%,0 100%,25% 50%);background:#ffe5a7;animation:travel 4s linear infinite}
.alternate path,.alternate i{animation-direction:reverse}
@keyframes travel{to{offset-distance:100%}}@keyframes trace{to{stroke-dashoffset:0}}`,
    '경로를 거꾸로 지우기',
    '경로 다시 그리기',
    'svg path',
  ),
  example(
    'pen-01mav561wayhbdbr7f0a1jz0bp',
    'VwYYpqw',
    'CSS 인덱스로 조절하는 단계별 페이드인',
    'card',
    '사용자 지정 속성 활용 글의 인덱스당 500ms 지연과 투명도 변화를 세 단계 카드에 적용하고 동시 등장과 비교한다.',
    '<section><article>01<br>구상</article><article>02<br>설계</article><article>03<br>제작</article></section>',
    `body{background:#eff1eb;color:#193a32}section{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
article{--order:0;background:#dc6939;color:white;padding:28px 0;border-radius:14px;font-size:clamp(19px,4vw,30px);line-height:1.8;font-weight:700;animation:sync 2.5s infinite alternate}
article:nth-child(2){--order:1;background:#a94d41}article:last-child{--order:2;background:#235749}
.alternate article{animation:stagger 2.5s calc(var(--order)*500ms) infinite alternate both}
@keyframes sync{0%,60%{opacity:1}100%{opacity:.2}}@keyframes stagger{0%{opacity:.14}40%,100%{opacity:1}}`,
    '0.5초씩 늦게 등장',
    '동시에 등장',
    'article:last-child',
  ),
  example(
    'pen-01mav562c9eyp1jfgrfsbfmemv',
    'bPEWGK',
    '글자마다 폭과 굵기가 숨 쉬듯 변하는 타이포그래피',
    'text',
    '가변 글꼴 글의 호흡 효과와 문자별 시차를 재구성했다. 원본 서체 없이 시스템 글꼴의 굵기와 가로 배율, 획 두께를 조합해 표현한다.',
    '<h1 aria-label="Breathe">' +
      [...'BREATHE'].map((c, i) => '<span style="--i:' + i + '">' + c + '</span>').join('') +
      '</h1>',
    `body{background:#101b2d;color:#c0eaff}h1{font:clamp(34px,10vw,74px) system-ui;margin:0 0 15px;display:flex;justify-content:center}
span{width:.84em;animation:inhale 2.8s ease-in-out calc(var(--i)*-180ms) infinite}
.alternate span{animation-delay:0s}
@keyframes inhale{0%,100%{font-weight:200;transform:scaleX(.65);-webkit-text-stroke:0;color:#b4bef4}50%{font-weight:900;transform:scaleX(1.05);-webkit-text-stroke:.03em;color:#6af5c0}}`,
    '모든 글자 함께 호흡',
    '차례대로 호흡',
    'h1 span:nth-child(4)',
  ),
  example(
    'pen-01mav562wkdad5s0c4mmndd8dg',
    'QeKEVp',
    '서로 다른 속도로 회전하며 맥동하는 햇살',
    'graphics',
    '폭염 일러스트 글에 설명된 두 겹의 마스크와 회전, 한 겹의 확대·축소를 CSS로 만들고 광선의 두 번째 층을 분리해 관찰한다.',
    '<figure></figure>',
    `body{background:radial-gradient(#ff8942,#a22d4b 74%);color:#fffce3}figure{width:min(51vw,39vh);aspect-ratio:1;margin:auto;position:relative;background:radial-gradient(closest-side,#fffdb7 48%,#ffda4f 51%,transparent 52%)}
figure:before,figure:after{content:"";position:absolute;inset:0;background:repeating-conic-gradient(#ffe867 0 5deg,transparent 5deg 14.4deg);mask-image:radial-gradient(closest-side,transparent 44%,#000 56%,transparent 100%);animation:spin 24s linear infinite}
figure:after{background:repeating-conic-gradient(#fff2a7 0 10deg,transparent 10deg 20deg);animation:spin 16s linear infinite reverse,glow 1.5s ease-in-out infinite alternate;transition:opacity .3s}
.alternate figure:after{opacity:0}@keyframes spin{to{rotate:360deg}}@keyframes glow{from{scale:.88}to{scale:1.27}}`,
    '맥동하는 빛 숨기기',
    '두 겹의 빛 보기',
    'figure',
  ),
  example(
    'pen-01mav563dadqgmxexpsa95f77z',
    'oJmZKK',
    '행과 열의 비율이 교차하는 그리드 애니메이션',
    'graphics',
    'CSS Grid 애니메이션 글의 행·열 트랙 보간을 네 칸의 추상 도형으로 재구성했다. 행과 열을 함께 움직이거나 열만 움직일 수 있다.',
    '<section><i></i><i></i><i></i><i></i></section>',
    `body{background:#f5ede0;color:#211a19}section{width:min(75vw,46vh);aspect-ratio:1;margin:auto;display:grid;gap:6px;animation:columns 2.3s infinite alternate ease-in-out,rows 1.6s infinite alternate ease-in-out;grid-template-rows:1fr 1fr}
i{background:#b23c30;border-radius:45% 0}i:nth-child(2){background:#ffb633;border-radius:0 45%}i:nth-child(3){background:#0e645b;border-radius:0 45%}i:last-child{background:#222d4e}
.alternate section{animation-name:columns}
@keyframes columns{from{grid-template-columns:1fr 3fr}to{grid-template-columns:3fr 1fr}}@keyframes rows{from{grid-template-rows:3fr 1fr}to{grid-template-rows:1fr 3fr}}`,
    '열만 움직이기',
    '행과 열 함께 움직이기',
    'section i:nth-child(3)',
  ),
]
