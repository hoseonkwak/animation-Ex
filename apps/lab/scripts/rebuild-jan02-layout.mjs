const base = `
*{box-sizing:border-box}
body{margin:0;display:grid;place-items:center;min-height:100vh;background:#192443;color:white;font:16px system-ui}
main{text-align:center;width:min(86vw,462px)}
section{display:grid;gap:9px}
i{display:grid;place-items:center;min-height:59px;border-radius:9px;font:700 16px monospace;color:#192443;background:#97dcd0}
i:nth-of-type(even){background:#9dbdfa}
output{display:block;margin:18px 0;font:14px monospace}
button{background:#ffcc74;color:#182035;font:600 15px system-ui;border:0;border-radius:22px;padding:10px 20px;cursor:pointer}
button:focus-visible{outline:3px solid #fff;outline-offset:4px}
`
const cells = (n) =>
  Array.from({ length: n }, (_, i) => '<i>' + String.fromCharCode(65 + i) + '</i>').join('')
const stamps = [
  [150, 50, '#de4a39'],
  [60, 90, '#6845af'],
  [125, 65, '#036361'],
  [80, 100, '#152e68'],
]
  .map(([w, h, fill], i) => {
    const stamp =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '"><rect width="100%" height="100%" rx="15" fill="' +
      fill +
      '"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" fill="white" font-family="monospace" font-size="23">' +
      ['NORTH', 'N', 'WAVE', '04'][i] +
      '</text></svg>'
    return (
      '<i><img alt="도형 ' +
      (i + 1) +
      '" src="data:image/svg+xml,' +
      encodeURIComponent(stamp) +
      '"></i>'
    )
  })
  .join('')
function make(slug, id, title, reason, html, css, start, end, initial, final, section = 'card') {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/michellebarker/pen/' + id,
    title,
    section,
    reason: 'CSS In Real Life의 ' + reason,
    html:
      '<main><section>' +
      html +
      '</section><output>' +
      initial +
      '</output><button aria-pressed="false">' +
      start +
      '</button></main>',
    css: base + css,
    js: `const main=document.querySelector('main'),btn=main.querySelector('button')
btn.onclick=()=>{
 const on=main.classList.toggle('on')
 btn.setAttribute('aria-pressed',String(on))
 btn.textContent=on?'${end}':'${start}'
 main.querySelector('output').textContent=on?'${final}':'${initial}'
}`,
    expected: { selector: 'main.on section i:last-child' },
  }
}
export const examples = [
  make(
    'pen-01mbanjyzpbv95nsp52mrp43t0',
    'vYWgvZK',
    '가로세로 비율이 다른 심벌을 같은 칸에 맞추기',
    'Aspect ratio logo grid에서 소개한 object-fit 효과를 직접 그린 SVG 네 개로 비교한다.',
    stamps,
    `body{background:#eae5db;color:#192443}section{grid-template-columns:repeat(2,1fr);max-width:366px;margin:auto}section i:nth-of-type(n){aspect-ratio:1.6;background:#fff;padding:12px;display:block}img{display:block;width:100%;height:100%;object-fit:contain}.on img{object-fit:fill}button{background:#192443;color:white}`,
    '칸 가득 늘리기',
    '원래 비율로 맞추기',
    'object-fit: contain',
    'object-fit: fill',
    'image',
  ),
  make(
    'pen-01mbank1bb1a460n2ecwccg7r8',
    'aMVLxb',
    '여섯 트랙에서 마지막 카드 두 장을 가운데로 모으기',
    '잔여 항목 글에 나온 6개 트랙과 nth-child 선택자를 이용해 두 장의 시작선만 옮긴다.',
    cells(8),
    `section{grid-template-columns:repeat(6,1fr)}i{grid-column:span 2}section i:nth-last-child(-n+2){background:#ffb480}.on i:nth-last-child(2):nth-child(3n+1){grid-column:2/span 2}.on i:last-child:nth-child(3n+2){grid-column:4/span 2}`,
    '두 장 가운데 정렬',
    '왼쪽 정렬',
    '시작선 1 · 3',
    '시작선 2 · 4',
  ),
  make(
    'pen-01mbank22vy3sp1gyk3tvxgpgr',
    'VgXwRJ',
    '플렉스 카드의 바깥 여백만 상쇄하기',
    '3열 플렉스 예시처럼 항목의 좌우 마진을 컨테이너의 음수 마진으로 상쇄한다.',
    '<div>' + cells(9) + '</div>',
    `section{display:block;outline:2px dashed #fda579}div{display:flex;flex-wrap:wrap;row-gap:14px}i{margin:0 14px;flex:0 0 calc(100% / 3 - 28px);background:#f8b595}.on div{margin-inline:-14px}`,
    '외곽선까지 맞추기',
    '바깥 여백 복원',
    'margin-inline: 0',
    'margin-inline: -14px',
  ),
  make(
    'pen-01mbank3bvwz6jh42es0xmrcph',
    'PdaBvj',
    '행과 열의 기준점을 따라 이동하는 세 블록',
    '상대 그리드의 두 축 배치를 참고해 하나의 기준 좌표 변경으로 우측과 하단 블록이 함께 이동한다.',
    cells(3),
    `section{--x:1;--y:1;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(6,34px);gap:0;background:linear-gradient(#50658c 1px,transparent 1px),linear-gradient(90deg,#50658c 1px,transparent 1px);background-size:12.5% 34px;outline:1px solid #50658c}i{grid-column:var(--x)/span 2;grid-row:var(--y)/span 2;margin:3px}i:nth-child(2){grid-column-start:calc(var(--x) + 2)}i:last-child{grid-row-start:calc(var(--y) + 2);background:#edb3ff}.on section{--x:5;--y:3}`,
    '오른쪽 아래로 이동',
    '처음 좌표로 이동',
    'A · 1열 1행',
    'A · 5열 3행',
    'dashboard',
  ),
  make(
    'pen-01mbankae2bn6gnrj7d8spwr5q',
    'vwyyWV',
    '긴 단어가 같은 비율의 그리드 열을 밀어낼 때',
    'Fr units 예시처럼 긴 낱말의 최소 너비가 주변 열에 미치는 영향을 줄바꿈 전후로 확인한다.',
    '<i>A</i><i>INTERCONTINENTAL</i><i>C</i>',
    `section{grid-template-columns:repeat(3,1fr);gap:6px}section i{font-size:clamp(12px,3.9vw,19px);height:108px}section i:nth-child(2){background:#ffbd8f}.on i{overflow-wrap:anywhere}`,
    '단어 안에서 줄바꿈',
    '단어 그대로 유지',
    'overflow-wrap: normal',
    'overflow-wrap: anywhere',
    'text',
  ),
  make(
    'pen-01mbankaznrw6ntfg7e8npwxf0',
    'MLVYOq',
    '플렉스 마지막 줄에 남은 카드의 간격 분배',
    '마지막 줄 정렬 글에서 두 장의 남은 공간을 양옆으로 나누거나 두 카드 사이에 몰아주는 차이를 보여준다.',
    cells(8),
    `body{background:#efe8e0;color:#28253c}section{display:flex;flex-wrap:wrap;justify-content:space-around;gap:0;row-gap:12px}section i:nth-of-type(n){flex:0 0 28%;background:#30436c;color:white}section i:nth-last-child(-n+2){background:#ad442f}.on section{justify-content:space-between}button{background:#28253c;color:white}`,
    '카드 사이로 공간 모으기',
    '양옆에 공간 나누기',
    'justify-content: space-around',
    'justify-content: space-between',
  ),
]
