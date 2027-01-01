const base = `
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#182538;color:#fcf6e7;font:16px system-ui,sans-serif}
main{width:min(88vw,456px);text-align:center}
section{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:59px;gap:7px;border-radius:14px;padding:8px;background:#30435b}
i{display:grid;place-items:center;background:#9ee7d9;color:#162537;border-radius:7px;font:700 16px monospace}
output{display:block;margin:18px 0;font:14px monospace}
button{font:600 15px system-ui;padding:12px 19px;border:0;border-radius:32px;background:#ffdb90;color:#162537;cursor:pointer}
button:focus-visible{outline:3px solid #fff;outline-offset:4px}
`
function demo(
  slug,
  id,
  title,
  reason,
  count,
  css,
  start,
  end,
  caption,
  changed,
  measure = '',
  onToggle = '',
) {
  const cells = Array.from(
    { length: count },
    (_, i) => '<i>' + String.fromCharCode(65 + i) + '</i>',
  ).join('')
  return {
    slug,
    canonicalUrl: 'https://codepen.io/michellebarker/pen/' + id,
    title,
    section: 'card',
    reason: 'CSS In Real Life의 ' + reason,
    html:
      '<main><section>' +
      cells +
      '</section><output></output><button aria-pressed="false">' +
      start +
      '</button></main>',
    css: base + css,
    js: `const stage=document.querySelector('main'),grid=stage.querySelector('section'),control=stage.querySelector('button')
function update(){
 const changed=stage.classList.contains('changed')
 const label=changed?'${changed}':'${caption}'
 stage.querySelector('output').textContent=label${measure}
}
control.onclick=()=>{
 const changed=stage.classList.toggle('changed')
 control.textContent=changed?'${end}':'${start}'
 control.setAttribute('aria-pressed',String(changed))
 ${onToggle}
 update()
}
new ResizeObserver(update).observe(grid)
update()`,
    expected: { selector: 'main.changed section i:last-child' },
  }
}
export const examples = [
  demo(
    'pen-01mb84rgrg7y1fk9mmwbswp0tm',
    'vqVJqX',
    '고정 칸을 유지하며 그리드 배치 순서 바꾸기',
    'order 설명에 따라 좌표를 지정한 B와 자동 배치된 F의 우선순위를 함께 앞당겨 움직이는 항목을 구별한다.',
    6,
    `i:nth-child(2){grid-area:1/2;background:#83bdff}i:last-child{background:#e5b5ff}
 .changed i:is(:nth-child(2),:last-child){order:-1}`,
    'B와 F의 순서 앞당기기',
    '기본 순서로 복원',
    'B · F  order: 0',
    'B · F  order: -1',
  ),
  demo(
    'pen-01mb84rh34prcbxjs94kaex92g',
    'mYWyjR',
    '그리드 비율의 합이 1보다 작을 때 남는 공간',
    'Fractions of fractions 설명을 따라 세 열의 비율 합이 1을 넘을 때와 밑돌 때를 비교하고 실제 미사용 폭을 측정한다.',
    3,
    `section{gap:0;padding:0;grid-template-columns:repeat(3,minmax(0,.5fr));grid-auto-rows:110px;background:repeating-linear-gradient(135deg,#33465d 0 6px,#293b51 6px 12px)}
 i{border:3px solid #182538}i:nth-child(2){background:#ffd295}i:last-child{background:#ffad9d}
 .changed section{grid-template-columns:repeat(3,minmax(0,.2fr))}`,
    '열마다 0.2fr 적용',
    '열마다 0.5fr 적용',
    '0.5fr × 3',
    '0.2fr × 3',
    " + ' · 남는 폭 ' + Math.round(grid.getBoundingClientRect().right-grid.lastElementChild.getBoundingClientRect().right) + 'px'",
  ),
  demo(
    'pen-01mb84rhdtqchfqtdk08d5cbk9',
    'KEXErp',
    '마지막 줄에 카드가 하나일 때만 세 칸 펼치기',
    '그리드 잔여 항목 처리 글에 따라 마지막 카드가 세 칸을 차지하는 조건을 카드 추가와 제거로 확인한다.',
    8,
    `body{background:#f6efe0;color:#18323c}section{background:#dae2d8}i{background:#245064;color:white}i:nth-child(7){background:#f69b6d;color:#192d33}
 i:last-child:nth-child(3n+1){grid-column:span 3}button{background:#193849;color:white}`,
    'H 카드 빼기',
    'H 카드 추가',
    '마지막 줄 · 두 장',
    '마지막 줄 · 한 장',
    '',
    "if(changed)grid.lastElementChild.remove();else grid.append(Object.assign(document.createElement('i'),{textContent:'H'}))",
  ),
  demo(
    'pen-01mb84rhvsn5eh3vzwvrxthpgf',
    'bzvGaE',
    '너비가 줄면 열 수를 다시 계산하는 그리드',
    'auto-fit과 minmax 예시에서 컨테이너에 따라 한 줄에 들어가는 카드 수가 바뀌는 방식을 구현한다.',
    6,
    `section{grid-template-columns:repeat(auto-fit,minmax(min(96px,100%),1fr));margin:auto}i:nth-child(even){background:#ffad83}
 .changed section{width:225px;max-width:100%}`,
    '그리드 폭 줄이기',
    '전체 폭 쓰기',
    '전체 폭',
    '좁은 폭',
    " + ' · '+getComputedStyle(grid).gridTemplateColumns.split(' ').length+'열'",
  ),
  demo(
    'pen-01mb84rj6bxdhq4zn3mq4d4mqs',
    'rPzLoV',
    '두 줄짜리 카드를 번갈아 놓을 때의 빈칸',
    'Grid auto flow problems에서 설명한 교차 배치를 자동 행 배치와 명시적 묶음 배치로 비교한다.',
    6,
    `section{grid-template-columns:repeat(5,1fr);grid-auto-rows:34px}
 i:nth-child(odd){grid-row:span 2;background:#ffb998}
 i:nth-child(4n+1){grid-column:1/span 2}i:nth-child(4n+2){grid-column:3}
 i:nth-child(4n+3){grid-column:3/span 2}i:nth-child(4n){grid-column:5}
 .changed i:nth-child(-n+2){grid-row-start:1}
 .changed i:nth-child(3),.changed i:nth-child(4){grid-row-start:3}
 .changed i:nth-child(n+5){grid-row-start:5}
 .changed i:nth-child(odd){grid-row-end:span 2}`,
    '두 줄씩 묶어 배치',
    '행 자동 배치',
    '행 시작점 자동',
    '행 시작점 1 · 3 · 5',
  ),
]
