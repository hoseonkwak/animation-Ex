const base = `
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#182538;color:#fff8ea;font:16px system-ui,sans-serif}
main{width:min(88vw,456px);display:grid;justify-items:center;gap:26px}
button{background:transparent;color:inherit;border:1px solid;border-radius:25px;font:inherit;padding:11px 19px;cursor:pointer}
button:focus-visible{outline:3px solid #f49471;outline-offset:4px}
output{font:15px monospace}
`
function make(slug, id, title, section, reason, html, css, start, end, selector, extra = '') {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/michellebarker/pen/' + id,
    title,
    section,
    reason: 'CSS In Real Life에서 소개한 ' + reason,
    html: '<main>' + html + '<button aria-pressed="false">' + start + '</button></main>',
    css: base + css,
    js: `const panel=document.querySelector('main'),control=document.querySelector('button')
control.onclick=()=>{
 const active=panel.classList.toggle('active')
 control.textContent=active?'${end}':'${start}'
 control.setAttribute('aria-pressed',String(active))
 ${extra}
}`,
    expected: { selector: 'main.active ' + selector },
  }
}
const paragraph =
  '언덕을 넘어 해변으로 가는 길에는 낮은 돌담이 이어집니다. 오후 햇살이 돌 틈 사이를 비추고 작은 풀잎이 바람에 흔들립니다. 길 끝에 도착하면 햇빛이 부서지는 물결과 멀리 떠 있는 섬이 한눈에 들어옵니다.'
export const examples = [
  make(
    'pen-01mbanjzhe1048n91s9ycvy24r',
    'ExPdJqb',
    '동심원 타일의 가로세로 비율로 만드는 연결 무늬',
    'background',
    '방사형 그라디언트의 반복 배경 크기를 바꿔 인접한 타일의 띠가 서로 만나는 위치를 비교한다.',
    '<div></div><output>80 × 80 px</output>',
    `div{width:100%;height:min(50vh,240px);border-radius:18px;background:repeating-radial-gradient(circle,#fcd999 0 7px,#be5660 7px 14px,#242749 14px 21px) center/80px 80px}
 .active div{background-size:148px 52px}`,
    '타일을 납작하게',
    '정사각형으로',
    'div',
    "panel.querySelector('output').textContent=active?'148 × 52 px':'80 × 80 px'",
  ),
  make(
    'pen-01mbank02s6kqqyq4n8569excs',
    'poyogzm',
    '겹친 카드의 경계에서 그림자 이음새 없애기',
    'card',
    '서로 포개진 구성 요소의 개별 그림자와 전체 외곽의 필터 그림자를 비교한다.',
    '<article><div>7월<br><strong>26</strong></div><p>토요일 · 15시<br><b>식물 드로잉</b></p></article>',
    `body{background:#e5e2cc;color:#273348}
 article{display:flex;align-items:center;justify-content:center;width:100%;padding:16px 0}
 div,p{background:#fffefa;border-radius:18px;padding:18px;box-shadow:0 10px 24px #23223777}
 div{padding:32px 44px 32px 22px;color:#ba473b}strong{font-size:52px;line-height:1.1}
 p{margin:0 0 0 -30px;width:56%;line-height:1.9}b{font-size:clamp(17px,4.8vw,23px)}
 .active article{filter:drop-shadow(0 10px 12px #23223777)}.active div,.active p{box-shadow:none}`,
    '카드 전체에 그림자',
    '두 칸에 각각 그림자',
    'article',
  ),
  make(
    'pen-01mbank2mk536agq2peghq82tw',
    'mQBRRX',
    'SVG 색상 행렬로 세 채널의 자리 바꾸기',
    'image',
    'feColorMatrix의 계수로 빨강과 초록, 파랑의 출력 순서를 순환시킨다.',
    '<svg viewBox="0 0 360 196" role="img" aria-label="겹쳐진 세 가지 색의 리본"><defs><filter id="shift" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 1 0 0 0 0 0 1 0 0 1 0 0 0 0 0 0 0 1 0"/></filter></defs><g><rect width="360" height="196" rx="20" fill="#fff0ce"/><path d="M-12 70 Q80 195 180 86 T372 112" stroke="#ea4c37"/><path d="M-12 110 Q80 -26 180 106 T372 52" stroke="#398ac9"/><circle cx="180" cy="96" r="38" fill="#29ae74"/></g></svg><output>RGB → RGB</output>',
    `svg{width:100%;border-radius:20px}path{fill:none;stroke-width:41}.active g{filter:url(#shift)}`,
    '채널 순환하기',
    '원래 색으로',
    'svg g',
    "panel.querySelector('output').textContent=active?'RGB → GBR':'RGB → RGB'",
  ),
  make(
    'pen-01mbank42yr54xt294yn9cwz9y',
    'WKWeqb',
    '잘린 다각형과 본문 사이의 여백 조절하기',
    'text',
    '동일한 다각형을 clip-path와 shape-outside에 적용하고 shape-margin을 조절해 글자와 그림 사이의 간격을 비교한다.',
    '<article><i></i>' + paragraph + '</article><output>shape-margin: 0px</output>',
    `article{width:100%;background:#fff5dd;color:#292243;padding:20px;border-radius:16px;line-height:1.75}
 i{float:left;width:37%;height:132px;--edge:polygon(0 0,100% 22%,58% 60%,85% 93%,0 100%);background:repeating-linear-gradient(45deg,#d85e57 0 16px,#edac54 16px 32px);clip-path:var(--edge);shape-outside:var(--edge)}
 .active i{shape-margin:22px}`,
    '도형 여백 넣기',
    '도형 여백 빼기',
    'article i',
    "panel.querySelector('output').textContent='shape-margin: '+(active?22:0)+'px'",
  ),
  make(
    'pen-01mbank8zmdy988j6v2br7e70s',
    'PoZVqYd',
    '색상환에서 기준색과 분할 보색 함께 돌리기',
    'graphics',
    'CSS 그라디언트 색상환 위에 기준색과 양쪽 분할 보색을 표시하고 하나의 변수로 세 점을 회전한다.',
    '<div><i></i><i></i><i></i></div><output>18° · 168° · 228°</output>',
    `main{--start:18deg}.active{--start:104deg}
 div{width:min(62vw,40vh,242px);aspect-ratio:1;border-radius:50%;position:relative;background:radial-gradient(circle,#182538 0 48%,transparent 49%),conic-gradient(red,yellow,lime,cyan,blue,magenta,red)}
 i{position:absolute;inset:0;--angle:var(--start);transform:rotate(var(--angle));transition:transform .32s}
 i:nth-child(2){--angle:calc(var(--start) + 150deg)}i:nth-child(3){--angle:calc(var(--start) + 210deg)}
 i:before{content:"";position:absolute;left:50%;top:8%;height:42%;width:2px;background:#ffffffe0}
 i:after{content:"";position:absolute;left:50%;top:8%;transform:translate(-50%,-50%);width:13%;aspect-ratio:1;border-radius:50%;border:4px solid white;background:hsl(var(--angle) 80% 55%);box-shadow:0 2px 10px #0006}`,
    '기준색 바꾸기',
    '처음 색으로',
    'div i:first-child',
    "panel.querySelector('output').textContent=active?'104° · 254° · 314°':'18° · 168° · 228°'",
  ),
  make(
    'pen-01mbank9ptq00jgdfryzn07r4s',
    'MWygYdm',
    '번개 실루엣에 여러 색의 그림자 쌓기',
    'graphics',
    '잘린 도형의 윤곽에 연속적인 drop-shadow 필터를 연결해 앞선 그림자도 다음 그림자의 입력이 되는 현상을 보여준다.',
    '<div><i></i></div>',
    `div{filter:drop-shadow(8px 5px #ff865f);margin:14px 0 30px}
 i{display:block;width:min(40vw,144px);height:min(42vh,212px);background:#ffe7aa;clip-path:polygon(45% 0,92% 0,55% 42%,95% 42%,8% 100%,36% 57%,0 57%)}
 .active div{filter:drop-shadow(8px 5px #ff865f) drop-shadow(16px 10px #da5683) drop-shadow(32px 20px #8162c9)}`,
    '그림자 세 겹 연결',
    '첫 그림자만',
    'div i',
  ),
  make(
    'pen-01mbankbh6660gpw3r95b78nsd',
    'bjJGLe',
    '문단 배경에 역방향 클리핑으로 홈 만들기',
    'text',
    '역방향 다각형으로 문단 바탕을 잘라내고 안쪽 글은 떠 있는 삼각형을 따라 흐르게 구성했다.',
    '<section><article><i></i>' + paragraph + '</article></section>',
    `section{background:repeating-linear-gradient(-45deg,#a63e5d 0 16px,#fbb36b 16px 32px);border-radius:16px;overflow:hidden;width:100%}
 article{background:#fff7e5;color:#233446;line-height:1.8;padding:0 18px 20px 0;display:flow-root;border-top:16px solid transparent}
 i{float:left;width:36%;height:140px;shape-outside:polygon(0 0,100% 50%,0 100%);shape-margin:16px}
 .active article{clip-path:polygon(0 0,100% 0,100% 100%,0 100%,0 156px,calc(36% - 6.48px) 86px,0 16px)}`,
    '문단 배경 도려내기',
    '배경 채우기',
    'section article',
  ),
]
