const base = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#15223b;color:#fffbeb;font:16px system-ui,sans-serif}
main{text-align:center;width:min(88vw,480px)}
button{font:inherit;background:transparent;color:inherit;border:1px solid;padding:11px 18px;border-radius:30px;margin-top:25px;cursor:pointer}
:focus-visible{outline:3px solid #f99554;outline-offset:4px}
output{font:14px monospace;display:block;margin-top:18px;overflow-wrap:anywhere}`
function make(
  slug,
  id,
  title,
  section,
  reason,
  markup,
  style,
  start,
  end,
  selector,
  setup = '',
  change = '',
) {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/michellebarker/pen/' + id,
    title,
    section,
    reason: 'CSS In Real Life의 ' + reason,
    html: '<main>' + markup + '<button aria-pressed="false">' + start + '</button></main>',
    css: base + style,
    js: `const panel=document.querySelector('main'), toggle=document.querySelector('button')
${setup}
toggle.onclick=()=>{
 const active=panel.classList.toggle('changed')
 toggle.setAttribute('aria-pressed',String(active))
 toggle.textContent=active?'${end}':'${start}'
 ${change}
}`,
    expected: { selector: 'main.changed ' + selector },
  }
}
export const examples = [
  make(
    'pen-01mb5hjhprs069xdnz5nzfhe4e',
    'wvMYZdN',
    '점과 사선의 배경 레이어 순서 바꾸기',
    'background',
    '다중 배경 예제를 참고해 타일 크기는 고정하고 방사형과 선형 배경의 겹침 순서만 바꾼다.',
    '<div></div><output>점 → 사선 → 바탕</output>',
    `div{--dot:radial-gradient(circle,#ff8c64 0 17px,transparent 18px);--line:linear-gradient(45deg,transparent 37%,#b0f8d9 37% 63%,transparent 63%);height:min(42vh,238px);border-radius:18px;background-color:#513980;background-image:var(--dot),var(--line);background-size:60px 60px}
.changed div{background-image:var(--line),var(--dot)}`,
    '사선을 앞으로',
    '점을 앞으로',
    'div',
    '',
    'document.querySelector("output").textContent=active?"사선 → 점 → 바탕":"점 → 사선 → 바탕"',
  ),
  make(
    'pen-01mb5hjjdrxks3m35e98r084j5',
    'RwrXXaB',
    '그라디언트 고리의 안쪽과 바깥쪽 그림자',
    'graphics',
    '그라디언트 그림자 설명을 토대로 투명한 구멍 두 곳과 외곽에 생기는 그림자의 방향을 함께 전환한다.',
    '<div></div>',
    `body{background:#ffefcf;color:#15223b}
div{margin:28px auto;width:min(76vw,370px);aspect-ratio:2/1;background:radial-gradient(circle closest-side,transparent 51%,#ff5b43 52% 98%,transparent 99%) left/50% 100% no-repeat,radial-gradient(circle closest-side,transparent 30%,#216488 31% 98%,transparent 99%) right/50% 100% no-repeat;filter:drop-shadow(12px 14px 3px #54224188);transition:filter .32s}.changed div{filter:drop-shadow(-12px -14px 3px #54224188)}`,
    '오른쪽 아래에서 비추기',
    '왼쪽 위에서 비추기',
    'div',
  ),
  make(
    'pen-01mb5hjk4gqrrhg1ne6kxm59t9',
    'oNXyJxv',
    '한 줄의 글자를 선택 가능한 원형 경로에 놓기',
    'text',
    'offset-distance 글자 배치 설명을 바탕으로 같은 인라인 문장을 평면과 원 사이에서 바꾸며 선택을 시험한다.',
    '<div><p>' +
      [...'OPEN · ORBIT · ']
        .map((c, i) => '<span style="--i:' + i + '">' + c + '</span>')
        .join('') +
      '</p></div><small>마우스로 글자를 선택해 보세요.</small>',
    `div{position:relative;width:260px;height:260px;margin:auto;border:1px dashed #699ab0;border-radius:50%;display:grid;place-items:center}p{margin:0;font:bold 23px monospace;color:#80edcd;white-space:pre;cursor:text}span{display:inline-block}span::selection{color:#132034;background:#ffc35b}.changed p{width:0;height:0;position:absolute;left:0;top:0}.changed span{offset-path:path("M129 31 a98 98 0 1 1 0 196 a98 98 0 1 1 0 -196");offset-distance:calc(var(--i)*100%/15);offset-anchor:center;position:relative;left:calc(var(--i)*-1ch)}small{display:block;margin-top:12px}`,
    '원형 경로로 정렬',
    '한 줄로 정렬',
    'p',
  ),
  make(
    'pen-01mb5hjmj9zd72995wsxmp244h',
    'gOOQyyL',
    '가장 긴 메뉴에 두 항목의 너비 맞추기',
    'navigation',
    '목록 폭 비교에서 inline-grid의 한 열이 자동으로 가장 긴 항목에 맞춰지는 현상을 재구성했다.',
    '<ul><li>도서</li><li>이달의 추천 전시 목록</li></ul><output></output>',
    `body{background:#f8eee2;color:#432e37}ul{display:inline-grid;justify-items:start;gap:10px;padding:0;margin:0;list-style:none}li{border-radius:8px;background:#524170;color:white;padding:18px 24px;text-align:left}li+li{background:#c04d37}.changed ul{justify-items:stretch}`,
    '같은 폭으로 맞추기',
    '내용에 맞추기',
    'li:first-child',
    `const measure=()=>document.querySelector('output').textContent=Array.from(document.querySelectorAll('li'),x=>x.offsetWidth+'px').join(' / ')
measure()
window.addEventListener('resize',measure)`,
    'measure()',
  ),
  make(
    'pen-01mb5hjn3ca8fevdvz3tsqks40',
    'zYOMYWv',
    '두 격자의 경계선을 합쳐 복합 그리드 만들기',
    'dashboard',
    '스크랩북 글에서 설명한 도구처럼 1~10열의 두 격자를 합치고 각 칸 너비를 fr 단위로 계산한다.',
    '<label>A <input type="number" min="1" max="10" value="4"></label><label>B <input type="number" min="1" max="10" value="5"></label><div></div><div></div><div></div><output></output>',
    `label{margin:8px}input{font:inherit;width:60px;padding:5px;border-radius:6px;border:0}div{display:grid;margin-top:12px}i{height:50px;background:#fc9675;border:1px solid #172037}div+div i{background:#91ddc5}div:last-of-type i{background:#ffc85e}div:last-of-type i:nth-child(odd){background:#fee8b2}`,
    '두 격자 합치기',
    '결과 접기',
    'div:last-of-type i:first-child',
    `const inputs=[...panel.querySelectorAll('input')],rows=panel.querySelectorAll('div')
function draw(){
const [a,b]=inputs.map(input=>Math.max(1,Math.min(10,Math.round(Number(input.value)||1))))
const marks=[...new Set([0,...Array.from({length:a},(_,i)=>(i+1)*b),...Array.from({length:b},(_,i)=>(i+1)*a)])].sort((x,y)=>x-y)
const widths=marks.slice(1).map((n,i)=>(n-marks[i])+'fr').join(' ')
const open=panel.classList.contains('changed')
rows.forEach((row,i)=>{
 const n=[a,b,open?marks.length-1:0][i]
 row.style.gridTemplateColumns=i===2?widths:'repeat('+n+',1fr)'
 row.replaceChildren(...Array.from({length:n},()=>document.createElement('i')))
})
panel.querySelector('output').textContent=open?widths:a+'열 + '+b+'열'
}
inputs.forEach(input=>input.oninput=draw)
draw()`,
    'draw()',
  ),
  make(
    'pen-01mb5hjntcf65np8pb9pm74jxd',
    'qBWrzLL',
    '문장 이름을 유지하며 글자별 색상 나누기',
    'text',
    '접근성 글에서 설명한 글자 분리 기법을 순수 JS로 작성했다. 제목은 하나의 접근 가능한 이름을 유지하고 색상 글자는 보조 기술에서 숨긴다.',
    '<h1>COLOR</h1><output>문자열 하나</output>',
    `h1{font:900 min(18vw,92px) system-ui,sans-serif;margin:0;letter-spacing:-.04em}span{color:hsl(calc(25 + 59 * var(--k)) 92% 74%);display:inline-block;animation:lift .4s ease-out calc(var(--k)*45ms)}@keyframes lift{50%{transform:translateY(-12px)}}`,
    '글자별 색상 적용',
    '한 문자열로 복원',
    'h1 span:first-child',
    `const title=panel.querySelector('h1'),text=title.textContent`,
    `if(active){
 title.setAttribute('aria-label',text)
 title.replaceChildren(...Array.from(text,(c,i)=>{
 const span=document.createElement('span')
 span.textContent=c
 span.style.setProperty('--k',i)
 span.setAttribute('aria-hidden','true')
 return span
 }))
}else{
 title.removeAttribute('aria-label')
 title.textContent=text
}
panel.querySelector('output').textContent=active?'aria-label = '+text:'문자열 하나'`,
  ),
]
