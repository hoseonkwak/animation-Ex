const style = `
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#102138;color:#f6f3e8;font:16px system-ui,sans-serif}
main{text-align:center;width:min(88vw,464px)}
section{display:grid;margin-inline:auto}
button{font:inherit;color:inherit;padding:11px 18px;background:transparent;cursor:pointer;border:1px solid;border-radius:28px;margin-top:20px}
button:focus-visible{outline:3px solid #ffc45f;outline-offset:4px}
output{display:block;font:14px monospace;margin-top:18px}
i{background:#76e2ce;font:600 15px system-ui;display:grid;place-items:center;color:#102138;border-radius:5px}
`
const cells = (n) => Array.from({ length: n }, (_, i) => '<i>' + (i + 1) + '</i>').join('')
function make(slug, id, title, reason, content, css, on, off, selector, measure) {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/michellebarker/pen/' + id,
    title,
    reason: 'CSS In Real Life의 ' + reason,
    section: 'card',
    html:
      '<main><section>' +
      content +
      '</section><output></output><button aria-pressed="false">' +
      on +
      '</button></main>',
    css: style + css,
    js: `const stage=document.querySelector('main'),btn=document.querySelector('button'),grid=document.querySelector('section'),first=grid.firstElementChild,output=document.querySelector('output')
function show(){
 output.textContent=${measure}
}
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'${off}':'${on}'
 show()
}
new ResizeObserver(show).observe(grid)
show()`,
    expected: { selector: 'main.changed ' + selector },
  }
}
export const examples = [
  make(
    'pen-01mbank4t0nkj02cjp2n2z52jn',
    'PaqMpy',
    '폭 기준을 넘을 때 바뀌는 CSS 변수 기본색',
    '변수 기본값 예제처럼 기준 폭 전까지 색상 변수를 선언하지 않고 var()의 대체값을 쓴다. 화면 대신 컨테이너 너비를 조절한다.',
    '<div>VAR</div>',
    `section{container-type:inline-size;width:180px}.changed section{width:100%}div{border-radius:16px;background:var(--ink,#f6ce78);transition:background .25s;color:#12263b;font:bold 44px system-ui;display:grid;place-items:center;min-height:158px}@container (min-width:240px){div{--ink:#65e0cc}}`,
    '기준 폭 넘기기',
    '기본값으로 돌아가기',
    'div',
    "grid.offsetWidth+'px · '+(getComputedStyle(first).getPropertyValue('--ink')||'기본색 #f6ce78')",
  ),
  make(
    'pen-01mbank5h382kgykp699n4sa5c',
    'mLprKY',
    '간격을 빼고 정사각형 격자 높이 계산하기',
    '비율 셀 예제처럼 격자 너비에서 간격 세 개를 빼고 4로 나눠 행 높이를 구한다.',
    cells(8),
    `section{--w:min(86vw,392px);--space:5px;width:var(--w);grid-template-columns:repeat(4,1fr);grid-auto-rows:calc((var(--w) - var(--space)*3)/4);gap:var(--space)}.changed section{--space:22px}i:nth-child(3n+2){background:#ffad87}`,
    '칸 간격 넓히기',
    '간격 좁히기',
    'i:first-child',
    "first.offsetWidth+' × '+first.offsetHeight+'px · 간격 '+getComputedStyle(grid).columnGap",
  ),
  make(
    'pen-01mbank68n6v38y9nk60y1dax3',
    'YLNxPQ',
    '본문과 같은 비율로 커지는 양쪽 여백',
    'minmax 첫 비교 예제처럼 너비 제한이 없는 1fr 열을 양끝 여백에도 적용한다.',
    '<i>왼쪽</i><b>1</b><b>2</b><b>3</b><i>오른쪽</i>',
    `section{width:76%;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px}.changed section{width:100%}i{background:repeating-linear-gradient(125deg,#28476d 0 5px,#213958 5px 10px);color:white;font-size:12px}b{background:#ffc45f;color:#102138;padding:65px 0}`,
    '전체 폭으로 늘리기',
    '줄여 보기',
    'b:first-of-type',
    " '여백 '+first.offsetWidth+'px · 본문 한 열 '+first.nextElementSibling.offsetWidth+'px'",
  ),
  make(
    'pen-01mbank6zrqt318pq3n6dpws2f',
    'VxYzyW',
    '사이드바 배경만 바깥쪽 끝까지 잇기',
    '가상 요소 예제에서 소개한 격자 배치와 쌓임 순서로 본문 위치는 유지하고 색면만 끝 열까지 늘린다.',
    '<article>FIELD<br>NOTES</article><aside>INDEX<br>01<br>02<br>03</aside>',
    `section{grid-template-columns:1fr 4fr 2fr 1fr;background:#fff1cc;color:#15314b;text-align:left;align-items:center;isolation:isolate}article{grid-area:1/2;font-weight:900;font-size:clamp(24px,6vw,42px);line-height:1;padding-block:65px}aside{grid-area:1/3;padding-left:9px;font:bold 15px/2 monospace}section::after{content:'';grid-area:1/3/2/4;background:#f89678;align-self:stretch;z-index:-1}.changed section::after{grid-column-end:-1}`,
    '배경을 끝까지 늘리기',
    '열 안으로 되돌리기',
    'aside',
    "'배경 끝선 '+getComputedStyle(grid,'::after').gridColumnEnd",
  ),
  make(
    'pen-01mbank7px5kj78veh7xv9x667',
    'JLprPb',
    '폭 구간별로 함께 바뀌는 트랙과 간격',
    'Sass 트랙 크기 예제의 구간별 열·행과 간격 변경을 컨테이너 쿼리로 재구성했다.',
    '<div>' + cells(4) + '</div>',
    `section{container-type:inline-size;width:192px}.changed section{width:100%}div{display:grid;grid-template-columns:60px 1fr;grid-template-rows:48px 60px;gap:6px}i:nth-child(odd){background:#f99780}@container (min-width:240px){div{grid-template-columns:90px 1fr;grid-template-rows:68px 100px;gap:18px}}@container (min-width:400px){div{grid-template-columns:144px 1fr;grid-template-rows:76px 126px;gap:28px}}`,
    '넓은 구간으로 이동',
    '좁은 구간으로 이동',
    'div',
    " '첫 열 '+first.firstElementChild.offsetWidth+'px · 간격 '+getComputedStyle(first).gap",
  ),
  make(
    'pen-01mbank8ea7g7t06avs4xaq22p',
    'YzEZzeM',
    '긴 카드 옆에서 비율을 지키는 행 정렬',
    '비율과 정렬 예제처럼 같은 행의 긴 글이 짧은 카드 높이에 주는 영향을 stretch와 start로 비교한다.',
    '<i>01</i><article>긴 글<br>두 번째<br>세 번째<br>네 번째<br>다섯 번째<br>여섯 번째</article><i>03</i>',
    `section{align-items:stretch;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}i{width:100%;aspect-ratio:2/1;min-height:0}.changed section{align-items:start}article{font-size:14px;line-height:30px;background:#cebfff;color:#18263a;border-radius:6px;padding-block:10px}`,
    '위쪽에 맞춰 비율 유지',
    '행 높이까지 늘리기',
    'i:first-child',
    "getComputedStyle(grid).alignItems+' · '+first.offsetWidth+' × '+first.offsetHeight+'px'",
  ),
]
