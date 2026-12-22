// 각 출처의 동작 설명만 참고한 독립 저작 예제. 원본 코드와 자산을 포함하지 않는다.
const sources = [
  [
    'pen-01m9wm26neh9jekd425k5c4s8f',
    'https://codepen.io/editor/alowpoly/pen/01a232a7-0734-77bf-910e-63958135b9fa',
  ],
  [
    'pen-01ma1dfk76xfgxjxep9sqj4aq5',
    'https://codepen.io/editor/leemeyer/pen/01a1467e-16d2-77dc-b046-72e1ed00e466',
  ],
  ['pen-01madhqng9krf0sea0zrg35pgq', 'https://codepen.io/samritha/pen/ExWqdQx'],
  ['pen-01madhqnznrd1zymxvajr5yzh7', 'https://codepen.io/samritha/pen/oNYRjdj'],
  ['pen-01madhqpfaffz1k1xrtqhbr6qs', 'https://codepen.io/samritha/pen/eYgdXye'],
  ['pen-01madhqpzdpr1fh2247676r7ck', 'https://codepen.io/samritha/pen/oNBvLNq'],
  [
    'pen-01madhy12kh91j6x00r14fp4ed',
    'https://codepen.io/anon/pen/01a01bf2-923c-750e-9fc5-b239d20e7e1a',
  ],
  ['pen-01madhy1t59w392ak0rv0ertyj', 'https://codepen.io/jdatapple/pen/YPyELeV'],
  [
    'pen-01madhy2hnf8ddemgts1jh3yfe',
    'https://codepen.io/anon/pen/01a01bf2-d843-766a-a1a3-095d59e6de20',
  ],
  [
    'pen-01madhy38xf9579tacmrd55r2x',
    'https://codepen.io/anon/pen/01a01bf3-2b7e-70bf-99a3-ebd01969fa18',
  ],
  ['pen-01madhy40h2zh0dq00trg3qpd6', 'https://codepen.io/chriscoyier/pen/ZYbjYLB'],
  [
    'pen-01madhy4qvp5ywh9p870jw0qxq',
    'https://codepen.io/anon/pen/01a01bf1-e81f-724e-bb6e-d574ac0c5bd6',
  ],
  [
    'pen-01madhy5fdm3m5xqfxyn6cg8zs',
    'https://codepen.io/anon/pen/01a01bf2-265f-717f-b460-6d85281229f3',
  ],
  ['pen-01madhy7a64k3mrcmjfzemd6t1', 'https://codepen.io/anon/pen/vEgqgob'],
  ['pen-01madhy7vzp6zxz7209y06ta78', 'https://codepen.io/anon/pen/EaZJrEy'],
  [
    'pen-01madhy8dnzphmts4gjtzgmptz',
    'https://codepen.io/editor/anon/pen/019fe98c-2d9b-71e4-849d-726543589635',
  ],
  ['pen-01madhy9hksbmjcf9nsgwbvjfd', 'https://codepen.io/anon/pen/azBOjeZ'],
  ['pen-01madhyan6wtr2ahjd2e9w62h3', 'https://codepen.io/anon/pen/pvNzZBb'],
]
export const examples = []
const frame =
  'body{margin:0;display:grid;place-items:center;min-height:100dvh;background:#142038;color:white;font:600 16px system-ui}main{display:grid;justify-items:center;gap:5vmin}section{position:relative;width:65vmin;aspect-ratio:1;display:grid;place-items:center}button{font:inherit;color:#102940;background:#95f4d7;border:none;border-radius:28px;padding:.65em 1.4em;cursor:pointer}button:hover{background:white}i,b{display:block}'
function make(n, title, section, reason, scene, label, css, js = '') {
  const [slug, canonicalUrl] = sources[n]
  examples.push({
    slug,
    canonicalUrl,
    title,
    section,
    reason,
    html: '<main><section>' + scene + '</section><button>' + label + '</button></main>',
    css: frame + css,
    js:
      "const panel=document.querySelector('section'), trigger=document.querySelector('button');\n" +
      (js || "trigger.onclick=()=>panel.classList.toggle('on')"),
  })
}
// 카드 게임의 쌓기 원리만 다룬다.
make(
  0,
  '트럼프 카드를 펼치고 모으는 부채꼴 전환',
  'card',
  '카드 더미의 순차 이동과 겹침을 연습하는 예제',
  ['A♠', '2♥', '3♠', '4♥', '5♠']
    .map((v, i) => '<i style="--n:' + (i - 2) + '">' + v + '</i>')
    .join(''),
  '카드 펼치기 · 모으기',
  'body{background:#145340}i{position:absolute;box-sizing:border-box;width:25vmin;height:36vmin;background:#fff7e7;color:#193c46;padding:2vmin;font:bold 4vmin Georgia;border-radius:2vmin;box-shadow:0 1vmin 3vmin #0015;transform-origin:50% 95%;rotate:calc(var(--n)*6deg);translate:calc(var(--n)*3vmin) 0;transition:.6s cubic-bezier(.25,.9,.4,1.4)}i:nth-child(even){color:#db414f}.on i{rotate:calc(var(--n)*19deg);translate:calc(var(--n)*7vmin) 0}',
)
make(
  1,
  '다섯 문구 중 하나만 드러나는 무작위 선택',
  'text',
  '한 번에 한 항목만 선택해 노출하는 CSS 조건 분기 원리',
  ['바람', '안개', '노을', '달빛', '물결']
    .map((v, i) => '<i ' + (i ? 'hidden' : '') + '>' + v + '</i>')
    .join(''),
  '다른 문구 뽑기',
  'section{background:linear-gradient(135deg,#312140,#9756a1);border-radius:50%}i[hidden]{display:none}i{font:900 13vmin system-ui;animation:open .55s}@keyframes open{from{opacity:0;translate:0 6vmin;filter:blur(8px)}}',
  'let index=0;trigger.onclick=()=>{panel.children[index].hidden=true;index=(index+1+Math.floor(Math.random()*4))%5;panel.children[index].hidden=false;panel.style.filter="hue-rotate("+index*56+"deg)"}',
)
// DEV 글의 두 번째부터 다섯 번째 CSS 아트
make(
  2,
  '한 조각씩 채워지는 피자 로더',
  'loading',
  '부채꼴 마스크를 이용한 피자 진행 표시',
  '<i></i>',
  '굽기 속도 전환',
  'section{background:#653325;border-radius:50%;box-shadow:0 0 0 2vmin #391b16}i{width:85%;aspect-ratio:1;border:3vmin solid #de8842;border-radius:50%;background:repeating-conic-gradient(#64301a 0 1deg,transparent 1deg 45deg),radial-gradient(circle,#ce4b35 28%,transparent 29%) center/14vmin 14vmin,#ffce65;animation:bake 3s steps(8) infinite}@property --a{syntax:"<angle>";initial-value:0deg;inherits:false}i{mask:conic-gradient(black var(--a),transparent 0)}@keyframes bake{from{--a:45deg}to{--a:405deg}}.on i{animation-duration:1s;filter:brightness(1.2)}',
)
make(
  3,
  '깃털을 들썩이며 인사하는 CSS 앵무새',
  'graphics',
  '곡선과 CSS 도형으로 그린 앵무새의 날갯짓',
  '<i><b></b></i>',
  '날개 펼치기',
  'body{background:#ffe8ad}i{position:absolute;width:30vmin;height:46vmin;background:#008b75;border-radius:18vmin 18vmin 0 28vmin}i:before,i:after,b{content:"";position:absolute}i:before{right:-9vmin;top:8vmin;width:13vmin;height:13vmin;border-radius:0 100% 0 0;background:#fa653f}i:after{width:9vmin;height:9vmin;top:6vmin;right:5vmin;background:radial-gradient(#10102d 33%,white 36%);border-radius:50%}b{top:17vmin;left:-4vmin;width:22vmin;height:34vmin;border-radius:12vmin 13vmin 25vmin 0;background:#224c9f;transform-origin:90% 15%;transition:.5s;animation:nod 1.2s infinite alternate}.on b{transform:rotate(65deg)}@keyframes nod{to{rotate:8deg}}',
)
make(
  4,
  '가속하는 자동차와 흐르는 도로',
  'graphics',
  '자동차 바퀴와 도로의 상대 속도를 맞추는 CSS 애니메이션',
  '<i><b></b><b></b></i>',
  '가속 · 감속',
  'body{background:#acdadc}section{--speed:1s;width:92vmin;aspect-ratio:2;overflow:hidden;background:linear-gradient(transparent 69%,#33415a 69%)}section:after{content:"";position:absolute;bottom:8%;width:100%;height:1vmin;background:repeating-linear-gradient(90deg,white 0 8vmin,transparent 8vmin 15vmin);animation:drive var(--speed) linear infinite}i{background:#ee5741;width:43vmin;height:12vmin;border-radius:4vmin 10vmin 2vmin 3vmin;display:flex;justify-content:space-around;position:relative}i:before{content:"";position:absolute;bottom:100%;width:22vmin;height:8vmin;border-radius:12vmin 15vmin 0 0;background:#24406a;border:1.5vmin solid #ee5741}b{margin-top:7vmin;width:7vmin;height:7vmin;border-radius:50%;background:repeating-conic-gradient(#fff 0 8deg,#20344a 8deg 60deg);border:1.5vmin solid #151b31;animation:roll var(--speed) linear infinite}@keyframes roll{to{rotate:360deg}}@keyframes drive{to{background-position:-30vmin 0}}.on{--speed:.32s;filter:hue-rotate(35deg)}',
)
make(
  5,
  '미소를 짓는 CSS 인물 드로잉',
  'graphics',
  'CSS로 그린 얼굴에 표정 변화를 추가한 일러스트',
  '<i><b></b></i>',
  '웃어 보기',
  'section{border-radius:50%;overflow:hidden;background:radial-gradient(ellipse at 50% 107%,#3a74cb 39%,transparent 40%),#f6d482}i{border-radius:45% 45% 46% 46%;width:33vmin;height:40vmin;background:#eeaf81;box-shadow:0 -5vmin #412944;position:relative;transition:.4s}i:before{content:"";position:absolute;top:39%;left:25%;width:3vmin;height:4vmin;border-radius:50%;background:#352543;box-shadow:14vmin 0 #352543;animation:blink 4s infinite}@keyframes blink{45%,55%{scale:1}50%{scale:1 .1}}b{position:absolute;bottom:22%;width:12vmin;height:1vmin;left:10vmin;background:#50224a;border-radius:0 0 8vmin 8vmin;transition:.4s}.on b{height:7vmin}.on i{rotate:-12deg}',
)
// CSS-Tricks random() 설명의 각 시각화
make(
  6,
  '같은 각도로 기울어진 반짝이는 별밭',
  'background',
  '별마다 다른 빛과 주기, 별 전체가 공유하는 기울기',
  '<div></div>',
  '별자리 바꾸기',
  'section{width:86vmin;aspect-ratio:1.5;background:radial-gradient(#36335e,#080f26);border-radius:4vmin}i{position:absolute;color:white;rotate:var(--tilt);text-shadow:0 0 1em currentColor;animation:blink alternate infinite}@keyframes blink{from{opacity:.14;scale:.6}to{opacity:1;scale:1}}',
  'function stars(){panel.replaceChildren();panel.style.setProperty("--tilt",Math.random()*70+"deg");for(let n=0;n<95;n++){const star=document.createElement("i");star.textContent=n%4?"•":"✦";star.style.cssText="left:"+Math.random()*92+"%;top:"+Math.random()*86+"%;font-size:"+(1+Math.random()*4)+"vmin;color:hsl("+Math.random()*360+" 90% 84%);animation-duration:"+(0.4+Math.random()*2)+"s;animation-delay:-"+Math.random()*2+"s";panel.append(star)}}stars();trigger.onclick=stars',
)
make(
  7,
  '별빛의 밝기와 그림자 색 조절',
  'background',
  '별마다 다른 색 그림자와 점멸 시간을 가진 항성 띠',
  '',
  '은하 색 바꾸기',
  'body{background:#0e1028}section{width:88vmin;aspect-ratio:1.6;transition:filter .5s}i{width:1vmin;height:1vmin;background:white;position:absolute;border-radius:50%;box-shadow:0 0 2vmin 1vmin currentColor;animation:shine 2s infinite alternate}@keyframes shine{to{opacity:.2;scale:.35}}',
  'for(let n=0;n<120;n++){const point=document.createElement("i");point.style.cssText="left:"+n*0.8+"%;top:"+(46+24*Math.sin(n/22)+Math.random()*28-14)+"%;color:hsl("+(195+Math.random()*85)+" 94% 64%);animation-delay:-"+Math.random()*4+"s";panel.append(point)}let hue=0;trigger.onclick=()=>panel.style.filter="hue-rotate("+(hue+=120)+"deg)"',
)
make(
  8,
  '무작위 색 타일의 모자이크 전환',
  'graphics',
  '정사각형 그리드의 칸마다 색조를 선택하는 시각화',
  '',
  '타일 섞기',
  'section{grid-template-columns:repeat(16,1fr);gap:.4vmin}i{width:100%;aspect-ratio:1;transition:background .5s,rotate .6s;border-radius:18%}',
  'function fill(){for(const tile of panel.children){tile.style.background="hsl("+Math.random()*360+" 75% 67%)";tile.style.rotate=Math.random()*180+"deg"}}for(let n=0;n<256;n++)panel.append(document.createElement("i"));fill();trigger.onclick=fill',
)
make(
  9,
  '색상 룰렛의 무작위 감속 회전',
  'graphics',
  '색상 구간을 고르고 점점 느리게 회전해 멈추는 원판',
  '<i></i>',
  '룰렛 돌리기',
  'section:after{position:absolute;content:"▼";font-size:8vmin;top:-5vmin;color:white}i{width:90%;aspect-ratio:1;border-radius:50%;background:radial-gradient(white 0 9%,transparent 10%),repeating-conic-gradient(#f58c84 0 45deg,#7372e3 45deg 90deg,#f7d985 90deg 135deg,#27b298 135deg 180deg);box-shadow:0 0 0 1.5vmin #374365;transition:rotate 2.4s cubic-bezier(.2,.8,.25,1)}',
  'let turn=0;trigger.onclick=()=>{turn+=720+45*Math.floor(Math.random()*8);panel.firstChild.style.rotate=(turn+22.5)+"deg"}',
)
make(
  10,
  '세 사각형의 무작위 좌표와 색상 이동',
  'graphics',
  '세 개의 고정 크기 정사각형이 독립적으로 색과 위치를 선택',
  '<i></i><i></i><i></i>',
  '위치 바꾸기',
  'section{background:#fff1dd;border-radius:4vmin}i{position:absolute;width:24%;aspect-ratio:1;border-radius:8%;transition:all .6s ease-in-out}',
  'function move(){Array.from(panel.children).forEach((box,n)=>{box.style.left=(n*26+Math.random()*22)+"%";box.style.top=Math.random()*76+"%";box.style.background="hsl("+Math.random()*360+" 70% 50%)"})}move();trigger.onclick=move',
)
make(
  11,
  '가로와 세로가 함께 변하는 랜덤 정사각형',
  'graphics',
  '한 번 뽑은 길이 값을 각 도형의 너비와 높이에 공유',
  '<i></i><i></i><i></i>',
  '크기 다시 뽑기',
  'section{grid-template-columns:repeat(3,1fr);width:87vmin;aspect-ratio:2}i{width:var(--side);height:var(--side);background:#ffa177;transition:width .6s,height .6s,translate .6s}i:nth-child(2){background:#a2f1ec}i:last-child{background:#9986ff}',
  'function size(){for(const box of panel.children){box.style.setProperty("--side",8+Math.random()*20+"vmin");box.style.translate="0 "+(Math.random()*15-7)+"vmin"}}size();trigger.onclick=size',
)
make(
  12,
  '팔레트 한 색으로 맞춰지는 세 개의 블록',
  'graphics',
  '팔레트에서 하나를 선택해 세 정사각형에 같은 색을 적용',
  '<i></i><i></i><i></i>',
  '팔레트 변경',
  'section{display:flex;gap:2vmin;justify-content:center}i{width:18vmin;aspect-ratio:1;background:var(--ink,#8edefa);transition:background .6s,rotate .6s}i:nth-child(2){transition-delay:.1s}i:last-child{transition-delay:.2s}.on i{rotate:135deg}',
  'const palette=["#8edefa","#f49a91","#e9e15f","#95fca6","#ba94ff"];let index=0;trigger.onclick=()=>{index=(index+1+Math.floor(Math.random()*4))%5;panel.style.setProperty("--ink",palette[index]);panel.classList.toggle("on")}',
)
// CSS-Tricks 주간 기사와 animation-trigger 예시
make(
  13,
  '열 수에 따라 바뀌는 셀 좌표 그리드',
  'dashboard',
  '격자 열 수에 맞춰 각 칸의 행과 열 번호를 다시 계산',
  '',
  '열 수 바꾸기',
  'section{width:82vmin;aspect-ratio:1.4;gap:1vmin;place-items:stretch}i{display:grid;place-items:center;background:#394d79;font:600 3vmin monospace;border-radius:1vmin;animation:appear .5s}i:nth-child(odd){background:#2e7a81}@keyframes appear{from{scale:.5;opacity:.3}}',
  'let cols=4;function layout(){panel.replaceChildren();panel.style.gridTemplateColumns="repeat("+cols+",1fr)";for(let n=0;n<24;n++){const cell=document.createElement("i");cell.textContent=(n%cols+1)+" · "+(Math.floor(n/cols)+1);panel.append(cell)}}layout();trigger.onclick=()=>{cols=cols===4?6:4;layout()}',
)
make(
  14,
  '포인터와 가까운 점이 커지는 격자',
  'graphics',
  '포인터와 격자 좌표 사이 거리로 이웃한 셀들의 크기 변화',
  '',
  '중심 옮기기',
  'section{grid-template-columns:repeat(9,1fr);touch-action:none}i{width:70%;border-radius:50%;aspect-ratio:1;background:#70ebc3;transition:scale .18s,opacity .18s}',
  'for(let n=0;n<81;n++)panel.append(document.createElement("i"));function wave(x,y){Array.from(panel.children).forEach((dot,n)=>{const distance=Math.hypot(n%9-x,Math.floor(n/9)-y);dot.style.scale=.22+1.15*Math.exp(-distance/2);dot.style.opacity=Math.max(.2,1-distance/8)})}panel.onpointermove=e=>{const box=panel.getBoundingClientRect();wave((e.clientX-box.left)*9/box.width-.5,(e.clientY-box.top)*9/box.height-.5)};wave(4,4);let x=1;trigger.onclick=()=>{wave(x,2);x=8-x}',
)
make(
  15,
  '시스템 테마를 따르는 낮과 밤 스위치',
  'button',
  '기기 테마를 기본으로 쓰다가 사용자가 선택하면 반대 상태로 전환',
  '<i></i>',
  '테마 전환',
  'body{background:#d7eeff;transition:background .5s}section{height:29vmin;background:#65abdd;border-radius:30vmin;transition:.55s}i{position:absolute;left:3vmin;width:23vmin;aspect-ratio:1;border-radius:50%;background:#ffe89a;transition:.55s;box-shadow:0 0 4vmin #fff7}body:has(.night){background:#07132e}.night{background:#304379}.night i{translate:36vmin;background:transparent;box-shadow:inset -6vmin -2vmin #eeeefa}',
  'const mode=matchMedia("(prefers-color-scheme: dark)");function set(night){panel.classList.toggle("night",night);trigger.setAttribute("aria-pressed",String(night))}set(mode.matches);mode.onchange=()=>set(mode.matches);trigger.onclick=()=>{mode.onchange=null;set(!panel.classList.contains("night"))}',
)
make(
  16,
  '클릭으로 정방향과 역방향을 오가는 페이드',
  'button',
  '재생과 역재생을 번갈아 호출해 같은 경로를 왕복하는 패널',
  '<i>장면 전환</i>',
  '페이드 전환',
  'section{background:#344d73;border-radius:5vmin}i{font:bold 6vmin system-ui;background:#ace4d9;color:#163349;padding:4vmin;border-radius:3vmin}',
  'const fade=panel.firstChild.animate([{opacity:1,transform:"translateY(0)"},{opacity:0,transform:"translateY(-15vmin)"}],{duration:850,fill:"both",easing:"ease-in-out"});fade.pause();trigger.onclick=()=>{if(fade.playState==="paused")fade.play();else fade.reverse()}',
)
make(
  17,
  '한 번에 비교하는 재생·일시 정지·역재생',
  'graphics',
  '한 트리거가 서로 다른 재생 동작을 적용하는 비교 예제',
  '<div>재생<i></i></div><div>일시 정지<i></i></div><div>역재생<i></i></div>',
  '세 동작 전환',
  'section{width:74vmin;aspect-ratio:1.3}div{width:100%;font-size:4vmin}i{margin-top:1vmin;background:#ffb98c;height:4vmin;border-radius:3vmin;transform-origin:left;animation:go 2s ease-in-out alternate infinite}div:nth-child(2) i{background:#88dad4}div:last-child i{background:#b899ef}@keyframes go{from{scale:.12 1}}',
  'const [play,pause,reverse]=Array.from(panel.querySelectorAll("i"),i=>i.getAnimations()[0]);play.pause();trigger.onclick=()=>{if(play.playState==="paused"){play.play();pause.pause()}else{play.pause();pause.play()}reverse.reverse()}',
)
