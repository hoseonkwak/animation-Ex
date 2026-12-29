const base = `
*{box-sizing:border-box}
body{display:grid;place-items:center;min-height:100vh;margin:0;background:#142337;color:#f6f4e7;font:16px system-ui,sans-serif}
main{text-align:center;width:min(88vw,480px)}
button{border:1px solid currentColor;border-radius:22px;padding:10px 18px;cursor:pointer;font:inherit;color:inherit;background:transparent;margin-top:22px}
button:focus-visible{outline:3px solid #e68c55;outline-offset:3px}
`

function example(
  slug,
  id,
  title,
  section,
  reason,
  html,
  css,
  on,
  off,
  selector,
  effect = '',
  init = '',
) {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/michellebarker/pen/' + id,
    title,
    section,
    reason: 'CSS In Real Life의 ' + reason,
    html: '<main>' + html + '<button aria-pressed="false">' + on + '</button></main>',
    css: base + css,
    js: `const main=document.querySelector('main'), button=document.querySelector('button')
${init}
button.onclick=()=>{
  const active=main.classList.toggle('changed')
  button.setAttribute('aria-pressed',String(active))
  button.textContent=active?'${off}':'${on}'
  ${effect}
}`,
    expected: { selector: 'main.changed ' + selector },
  }
}

const route = 'M 22 95 C 75 -102 132 282 248 62'
const masks = Array.from(
  { length: 10 },
  (_, i) =>
    `radial-gradient(circle at calc(50% + 30% * cos(${36 * i}deg)) calc(50% + 30% * sin(${36 * i}deg)),black var(--radius),transparent calc(var(--radius) + 1%))`,
).join(',')
export const examples = [
  example(
    'pen-01mb0dytbyzev39fch2ff59dne',
    'OJNErew',
    '소실점을 옮겨 들여다보는 원근 터널',
    'graphics',
    '3D 변환 글에 나온 부모의 perspective-origin을 옮겨 서로 다른 깊이의 사각형이 모이는 방향을 바꾼다.',
    '<section>' +
      Array.from({ length: 11 }, (_, i) => '<i style="--n:' + i + '"></i>').join('') +
      '</section>',
    `section{position:relative;height:min(55vw,275px);perspective:280px;perspective-origin:18% 20%;transition:perspective-origin .4s}
.changed section{perspective-origin:82% 80%}
i{position:absolute;inset:0;border:6px solid hsl(calc(164 + var(--n)*12) 78% 69%);border-radius:20px;transform:translateZ(calc(var(--n) * -100px))}`,
    '오른쪽 아래로 시점 이동',
    '왼쪽 위로 시점 이동',
    'section i:last-child',
  ),
  example(
    'pen-01mb0dyv37mhkmp25vzk46jqj8',
    'gOboBxB',
    '곡선 위 이동 거리와 진행 방향을 조절하는 화살표',
    'graphics',
    '단순 offset-path 예제에서 소개한 거리 값에 따른 이동을 직접 탐색하고 진행 방향이 곡선에 맞춰지는 모습을 관찰한다.',
    '<div><svg viewBox="0 0 270 180"><path d="' +
      route +
      '" stroke="#7795bc" stroke-width="3" stroke-dasharray="5 6" fill="none"/></svg><i></i></div><label>이동 거리 <output>0%</output><input type="range" min="0" max="100" value="0"></label>',
    `main{width:270px}div{position:relative}svg{display:block}i{position:absolute;inset:0 auto auto 0;width:36px;height:32px;clip-path:polygon(0 0,100% 50%,0 100%,24% 50%);background:#ffb876;offset-path:path("${route}");transition:offset-distance .36s ease-in-out}
input{display:block;width:100%;accent-color:#ffb876;margin:14px 0 0}`,
    '종점까지 이동',
    '출발점으로 이동',
    'div i',
    `slider.value=active?100:0
slider.dispatchEvent(new Event('input'))`,
    `const slider=main.querySelector('input')
slider.oninput=event=>{
  const distance=event.target.value+'%'
  main.querySelector('i').style.offsetDistance=distance
  main.querySelector('output').textContent=distance
}`,
  ),
  example(
    'pen-01mb0dywhjvjf0bjtyndn2qmnk',
    'NWovoda',
    '원형으로 배열한 마스크 너머로 드러나는 해안 풍경',
    'image',
    '삼각함수로 중심을 배치한 방사형 그라디언트를 이미지 마스크에 적용해 열 개의 창을 하나로 합친다.',
    '<svg viewBox="0 0 400 300" role="img" aria-label="석양이 비치는 해안"><rect width="400" height="300" fill="#ffaf87"/><circle cx="191" cy="125" r="46" fill="#ffefad"/><path fill="#366487" d="M0 151H400V300H0Z"/><path fill="#904b63" d="M0 55L160 175H0ZM400 66L282 112L225 159H400Z"/><path fill="#ffcc89" d="M136 162H238L161 170L227 184H124L205 176ZM188 188L242 200H158L206 197ZM115 224L232 210L175 228Z"/></svg>',
    `@property --radius{syntax:"<percentage>";inherits:false;initial-value:8%}
svg{display:block;mask-image:${masks};transition:--radius .38s}
.changed svg{--radius:43%}`,
    '마스크 넓히기',
    '원형 창으로 되돌리기',
    'svg',
  ),
  example(
    'pen-01mb0dyxz3r3qn11b5mkxtem5k',
    'eYLNepQ',
    '탐색 열을 늘리면 남은 폭에 맞춰지는 작업 영역',
    'navigation',
    'CSS resize 글에서 설명한 탐색 열의 아래 모서리를 가로로 드래그하고 1fr 열이 남은 폭을 채우는 동작을 구현한다.',
    '<section><nav>목록<i>기획</i><i>디자인</i><i>개발</i></nav><article>작업 영역<div></div></article></section>',
    `section{display:grid;grid-template-columns:auto 1fr;text-align:left;border-radius:15px;overflow:hidden}
nav{width:90px;min-width:82px;max-width:min(49vw,240px);resize:horizontal;overflow:auto;background:#324b69;padding:18px 12px}
i{display:block;font-style:normal;font-size:14px;margin-top:17px;color:#d5e9fc}
article{background:#dfede9;color:#23453d;padding:18px 12px;min-width:0}
div{height:110px;margin-top:16px;border-radius:9px;background:repeating-linear-gradient(90deg,#348684 0 12%,#b5ddcd 12% 20%)}`,
    '탐색 열 넓히기',
    '기본 너비로 복원',
    'nav',
    "main.querySelector('nav').style.width=active?'min(49vw,240px)':'90px'",
  ),
  example(
    'pen-01mb0dyyp3gb7b5t8ay9fms343',
    'oNyrbNq',
    '세로쓰기에서 바뀌는 타원 모서리의 시작점',
    'card',
    '논리 모서리 글에서 소개한 vertical-rl 적용 전후의 타원 반지름을 비교한다. 가로와 세로 반지름의 크기를 다르게 지정했다.',
    '<section><p>가로쓰기</p><p>가로쓰기</p></section>',
    `body{background:#f5e6ce;color:#492c42}section{display:flex;gap:16px}
p{margin:0;width:calc(50% - 8px);height:194px;display:grid;place-items:center;font-weight:700;background:#ff966f;border-start-start-radius:85% 18%;border-end-end-radius:24% 52%}
p:last-child{background:#bba6e6}.changed p:last-child{writing-mode:vertical-rl}`,
    '오른쪽만 세로쓰기',
    '가로쓰기로 복원',
    'p:last-child',
    "main.querySelector('p:last-child').textContent=active?'세로쓰기':'가로쓰기'",
  ),
]
