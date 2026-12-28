const base = `
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif;color:#f2f8ff;background:#111728}
main{text-align:center;width:min(86vw,490px)}
button{padding:11px 20px;border-radius:24px;background:transparent;color:inherit;border:1px solid currentColor;font:inherit;cursor:pointer;margin-top:19px}
button:focus-visible{outline:3px solid #f9a448;outline-offset:4px}
`
function demo(
  slug,
  id,
  title,
  section,
  reason,
  html,
  css,
  first,
  second,
  selector,
  init = '',
  toggle = '',
) {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/michellebarker/pen/' + id,
    title,
    section,
    reason: 'CSS In Real Life의 ' + reason,
    html: '<main>' + html + '<button aria-pressed="false">' + first + '</button></main>',
    css: base + css,
    js: `const stage=document.querySelector('main'),control=document.querySelector('button')
${init}
control.onclick=()=>{
const active=stage.classList.toggle('alternate')
control.textContent=active?'${second}':'${first}'
control.setAttribute('aria-pressed',String(active))
${toggle}
}`,
    expected: { selector: 'main.alternate ' + selector },
  }
}

const orbits = Array.from({ length: 36 }, (_, i) => '<i style="--i:' + i + '"></i>').join('')
const scene = `<svg viewBox="0 0 360 240" role="img" aria-label="산과 호수 일러스트"><rect width="360" height="240" fill="#d2e3fb"/><circle cx="204" cy="89" r="66" fill="#ffb959"/><path d="M0 65L114 128L267 33L360 99V240H0Z" fill="#9194ba"/><path d="M0 94L172 153L360 89V240H0Z" fill="#334778"/><path d="M0 157H360L210 180L300 190L22 240H0V213L179 185Z" fill="#93b4cb"/></svg>`

export const examples = [
  demo(
    'pen-01maxtmpj7kceryt64wbhdgxen',
    'abNKPqO',
    '평면과 입체 사이에서 펼쳐지는 세 장의 레이어',
    'card',
    '3D 변환 글에 나온 부모의 transform-style을 바꾸며 자식 요소의 깊이 차이가 합쳐지는 현상을 관찰한다.',
    '<section><div><i>A</i><i>B</i><i>C</i></div></section>',
    `body{background:#201849}section{height:min(52vw,255px);display:grid;place-items:center;perspective:720px}div{width:min(40vw,202px);aspect-ratio:1.3;transform-style:preserve-3d;transform:rotateX(24deg) rotateY(-44deg);animation:scan 4s ease-in-out infinite alternate}
i{position:absolute;inset:0;display:grid;place-items:center;border-radius:15px;font:700 min(14vw,66px) system-ui;background:#226ccfdf;border:2px solid #fff9;transform:translateZ(max(-16vw,-76px))}i:nth-child(2){background:#9341ccdf;transform:none}i:last-child{background:#fc7058de;transform:translateZ(min(16vw,76px))}
.alternate div{transform-style:flat}@keyframes scan{to{transform:rotateX(14deg) rotateY(-62deg)}}`,
    '깊이 합치기',
    '입체로 펼치기',
    'section div',
  ),
  demo(
    'pen-01maxtmrswf9vm2ymy6sd2r34p',
    'qBEpmGK',
    '타원 궤적이 겹쳐 그리는 스피로그래프',
    'graphics',
    'CSS 모션 경로 글에서 소개한 스피로그래프를 원을 따라 이동하는 타원들의 회전 비율을 바꾸며 재구성했다.',
    '<div>' + orbits + '</div>',
    `body{background:#100c21}div{width:min(76vw,50vh,330px);aspect-ratio:1;position:relative;margin:auto}
i{position:absolute;width:47%;height:18%;border:2px solid hsl(calc(155 + var(--i)*4) 94% 72%);border-radius:100%;offset-path:circle(25% at 50% 50%);animation:spiral 12s linear infinite;animation-delay:calc(var(--i)*-1s/3);mix-blend-mode:screen}
@keyframes spiral{from{offset-distance:0%;transform:rotate(0)}to{offset-distance:100%;transform:rotate(var(--spin,360deg))}}
.alternate div{--spin:1080deg}`,
    '회전 비율 세 배로',
    '기본 회전으로',
    'div i:first-child',
  ),
  demo(
    'pen-01maxtmshypac5mbj8vbm2gd4d',
    'xxKGyvd',
    '획의 굵기와 곡률을 조절하는 벡터 글자 실험',
    'text',
    'Movement 글꼴 데모에서 설명한 굵기와 곡률 두 축을 독립 조작한다. 원본 폰트가 아닌 직접 그린 SVG 글자로 두 축을 모사했다.',
    '<svg viewBox="0 0 310 120" role="img" aria-label="WOW"><path/><ellipse cx="155" cy="60" rx="36" ry="43"/><path transform="translate(190 0)"/></svg><label>획 굵기<input type="range" min="2" max="22" value="6"></label><label>곡률<input type="range" min="0" max="40" value="0"></label>',
    `body{background:#f6dfb6;color:#3a281f}svg{display:block;width:100%;fill:none;stroke:#af402d;stroke-linecap:round;stroke-linejoin:round;margin-bottom:28px;transition:stroke-width .3s}label{display:flex;gap:18px;align-items:center;max-width:290px;margin:14px auto}input{flex:1;accent-color:#af402d}`,
    '두껍고 둥글게',
    '가늘고 각지게',
    'svg path:first-child',
    `const [weight,arc]=document.querySelectorAll('input')
function draw(){
const bend=Number(arc.value)
document.querySelector('svg').style.strokeWidth=weight.value
for(const p of document.querySelectorAll('path'))p.setAttribute('d','M14 17 Q'+(25-bend*.43)+' '+(60+bend)+' 37 103 Q'+(48+bend*.3)+' '+(68+bend*.5)+' 60 37 Q'+(71-bend*.3)+' '+(68+bend*.5)+' 83 103 Q'+(94+bend*.43)+' '+(60+bend)+' 106 17')
}
weight.oninput=arc.oninput=draw
draw()`,
    `weight.value=active?21:6
arc.value=active?40:0
draw()`,
  ),
  demo(
    'pen-01maxtmv1r59xpprhtks5qg19j',
    'MWLQwpJ',
    '두 겹의 빗방울 무늬를 반 칸씩 엇갈리기',
    'background',
    '빗방울 그라디언트 글 마지막 단계처럼 두 가상 요소의 마스크를 반 칸씩 밀어 엇갈린 열과 정렬된 열을 비교한다.',
    '<div></div>',
    `body{background:#13334d}div{position:relative;aspect-ratio:1.54;border-radius:20px;overflow:hidden;background:#204765;--w:min(17.2vw,98px)}
div:before,div:after{content:"";position:absolute;inset:0;background:linear-gradient(125deg,#84faf3,#3d99df);mask:radial-gradient(circle at 50% 56%,#000 13%,transparent 13.8%),conic-gradient(from 158deg at 50% 30%,#000 44deg,transparent 44.5deg),linear-gradient(#000 56%,transparent 56%);mask-size:var(--w) var(--w);mask-composite:add,intersect;mask-position:center center;animation:fall 6s linear infinite}
div:after{background:linear-gradient(125deg,#b8dcff,#adaaeb);inset:calc(var(--w)*-1) 0 0 calc(var(--w)*-1);transition:transform .32s}
.alternate div:after{transform:translateX(calc(var(--w)*.5))}
@keyframes fall{to{mask-position:50% calc(50% + var(--w))}}`,
    '세로로 정렬하기',
    '엇갈리게 놓기',
    'div',
  ),
  demo(
    'pen-01maxtmvs7djtkkfwt8n0aherg',
    'oNmemgr',
    '삼각함수로 배치한 색점과 풍경의 혼합',
    'image',
    '방사형 그라디언트 글에 나온 삼각함수와 mix-blend-mode를 적용해 직접 그린 산과 호수 위에 색점 고리를 합성한다.',
    '<div>' + scene + '<i></i></div>',
    `body{background:#203451}div{position:relative;isolation:isolate;overflow:hidden;border-radius:16px}svg{display:block;width:100%}i{position:absolute;inset:0;mix-blend-mode:multiply}.alternate i{mix-blend-mode:screen}`,
    '밝게 혼합하기',
    '곱하기로 혼합',
    'div i',
    `document.querySelector('i').style.background=Array.from({length:18},(_,i)=>{
const a=(i*20)+'deg'
return 'radial-gradient(circle at calc(50% + 23% * cos('+a+')) calc(50% + 34.5% * sin('+a+')),hsl('+i*20+' 95% 58%) 0 8%,transparent 8.5%)'
}).join(',')`,
  ),
  demo(
    'pen-01maxtmwh1xs1bvc4vmwbwz2yc',
    'XWpVOmb',
    '기울기가 흔들리는 무지개 띠',
    'background',
    '그라디언트 글에서 소개한 @property로 무지개 띠의 각도를 보간하고 흔들리는 폭을 바꾼다.',
    '<div></div>',
    `@property --angle{syntax:"<angle>";inherits:false;initial-value:0deg}
body{background:#281944}div{--swing:12deg;aspect-ratio:1.52;border-radius:18px;background:repeating-linear-gradient(var(--angle),#e75e71 0 8%,#ffae43 8% 16%,#f9e981 16% 24%,#41c197 24% 32%,#4d8fdd 32% 40%,#8c62c4 40% 48%);animation:rock 2.6s ease-in-out infinite alternate}
.alternate div{--swing:74deg}
@keyframes rock{from{--angle:calc(90deg - var(--swing))}to{--angle:calc(90deg + var(--swing))}}`,
    '흔들림 키우기',
    '부드럽게 흔들기',
    'div',
  ),
]
