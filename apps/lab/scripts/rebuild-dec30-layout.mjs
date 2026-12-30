const base = `
*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;background:#102833;color:#f6f2e9;font:16px system-ui,sans-serif}
main{width:min(86vw,480px);text-align:center}button,select{font:600 15px system-ui;border:0;padding:11px 17px;border-radius:22px;background:#ffdc94;color:#172830;cursor:pointer}
button{margin-top:20px}button:focus-visible,select:focus-visible{outline:3px solid #58e0c1;outline-offset:4px}
output{display:block;font:14px monospace;margin-top:15px}
`
function make(slug, pen, title, section, reason, html, css, label, js, selector) {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/michellebarker/pen/' + pen,
    title,
    section,
    reason: 'CSS In Real Life의 ' + reason,
    html: '<main>' + html + '<button>' + label + '</button></main>',
    css: base + css,
    js: "const stage=document.querySelector('main'),btn=stage.querySelector('button')\n" + js,
    expected: { selector },
  }
}
const colors =
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(
    ' ',
  )
export const examples = [
  make(
    'pen-01mb2yzhy2kdj86q8z5rkzhf72',
    'KKgzJQy',
    '중첩된 오버레이가 덮는 기준 영역 바꾸기',
    'card',
    '오버레이 유틸리티 글에서 설명한 깊은 자손의 절대 위치 기준을 안쪽 패널과 바깥 카드로 변경한다.',
    '<article><section><i></i><strong>HORIZON</strong></section></article><output>section · relative</output>',
    'article{position:relative;border-radius:24px;overflow:hidden;background:radial-gradient(circle at 74% 24%,#ffcb75 0 9%,transparent 9.5%),linear-gradient(155deg,transparent 55%,#104a53 55%),linear-gradient(25deg,#31928e 48%,#ff8d75 48%);padding:68px 12%}section{position:relative;padding:24px 0;border:1px dashed white}strong{position:relative;letter-spacing:.15em}i{position:absolute;inset:0;background:#151e38c9}.outer section{position:static}',
    '카드 전체 덮기',
    `btn.onclick=()=>{
 const on=stage.classList.toggle('outer')
 stage.querySelector('output').textContent=on?'article · relative':'section · relative'
 btn.textContent=on?'안쪽 패널만 덮기':'카드 전체 덮기'
}`,
    'main.outer i',
  ),
  make(
    'pen-01mb2yzk7asrd2z4ga6a2vezqr',
    'abdKLLz',
    '반복 타일 폭으로 지그재그 무늬 조절하기',
    'background',
    '지그재그 실험에서 반복 그라디언트의 간격을 조절하는 기법을 옮겼다.',
    '<div></div><output>48px</output><input type="range" min="32" max="120" step="4" value="48" aria-label="무늬 폭">',
    'div{height:min(240px,44vh);border-radius:18px;--w:48px;background:linear-gradient(135deg,#ed724d 25%,transparent 25%) calc(.5 * var(--w)) 0,linear-gradient(225deg,#ed724d 25%,transparent 25%) calc(.5 * var(--w)) 0,linear-gradient(315deg,#ed724d 25%,transparent 25%),linear-gradient(45deg,#ed724d 25%,#ffdfa0 25%);background-size:var(--w) var(--w)}input{display:block;width:78%;margin:16px auto 0;accent-color:#ffb45d}',
    '넓은 무늬로 변경',
    `const range=stage.querySelector('input')
range.oninput=()=>{
 stage.querySelector('div').style.setProperty('--w',range.value+'px')
 stage.querySelector('output').textContent=range.value+'px'
 btn.textContent=range.value>70?'좁은 무늬로 변경':'넓은 무늬로 변경'
}
btn.onclick=()=>{range.value=range.value>70?48:96;range.oninput();stage.classList.add('adjusted')}`,
    'main.adjusted div',
  ),
  make(
    'pen-01mb2yzks6rf2rps3kcpz7tx17',
    'RwrXXby',
    '투명한 그림의 사각 그림자와 윤곽 그림자 비교',
    'image',
    'box-shadow와 drop-shadow 비교 글을 직접 그린 종이비행기로 재구성했다.',
    '<figure><svg viewBox="0 0 180 150" width="168" aria-label="종이비행기"><path fill="#fa684a" d="M8 65 170 9 116 138 68 90Z"/><path fill="#235474" d="M68 90 170 9 86 102 70 132Z"/></svg></figure><output>box-shadow</output>',
    'figure{margin:0;background:#fae7c1;padding:32px;border-radius:18px}svg{overflow:visible;box-shadow:10px 14px 7px #23273970}.contour svg{box-shadow:none;filter:drop-shadow(10px 14px 7px #23273970)}',
    '윤곽에 그림자 넣기',
    `btn.onclick=()=>{
 const on=stage.classList.toggle('contour')
 stage.querySelector('output').textContent=on?'filter: drop-shadow()':'box-shadow'
 btn.textContent=on?'사각 그림자로 복귀':'윤곽에 그림자 넣기'
}`,
    'main.contour svg',
  ),
  make(
    'pen-01mb2yzmgpzms5fb3shfbxgjp5',
    'mdezJwG',
    'CSS 색상 이름 148개를 RGB 값과 비교하기',
    'form',
    '이름이 있는 CSS 색상 목록을 선택지로 만들고 브라우저의 실제 색상 계산값을 보여준다.',
    '<div></div><select aria-label="CSS 색상">' +
      colors.map((c) => '<option>' + c + '</option>').join('') +
      '</select><output></output>',
    'div{height:min(36vh,170px);border-radius:18px;margin-bottom:18px;box-shadow:inset 0 0 0 1px #ffffff60}select{background:white}',
    '다른 색상 살펴보기',
    `const pick=stage.querySelector('select'),sample=stage.querySelector('div')
pick.onchange=()=>{
 sample.style.backgroundColor=pick.value
 stage.querySelector('output').textContent=getComputedStyle(sample).backgroundColor
}
pick.value='coral';pick.onchange()
btn.onclick=()=>{pick.selectedIndex=(pick.selectedIndex+39)%pick.length;pick.onchange();stage.classList.add('sampled')}`,
    'main.sampled div',
  ),
  make(
    'pen-01mb2yzn81gxjc8k83rqmfhwr6',
    'mdyYxGG',
    '고정 높이에 따라 다음 열로 넘어가는 카드 묶음',
    'gallery',
    '메이슨리 대안 설명에서 소개한 부모 높이 제한을 세로 방향 flex 줄바꿈으로 비교한다. 최단 열 계산을 사용하지 않는다.',
    '<section>' +
      [54, 72, 46, 62, 44, 58, 53, 71]
        .map((h, i) => '<i style="height:' + h + 'px">' + (i + 1) + '</i>')
        .join('') +
      '</section><output>height: 200px</output>',
    'section{display:flex;flex-flow:column wrap;gap:6px;background:#ffffff18;outline:1px dashed #ffffff80}section{height:200px}.tall section{height:280px}i{display:grid;place-items:center;flex:none;background:#89d7c8;color:#183346;font:700 17px monospace;border-radius:10px}i:nth-child(odd){background:#ffb08c}',
    '열 높이 늘리기',
    `btn.onclick=()=>{
 const on=stage.classList.toggle('tall')
 stage.querySelector('output').textContent=on?'height: 280px':'height: 200px'
 btn.textContent=on?'열 높이 줄이기':'열 높이 늘리기'
}`,
    'main.tall section',
  ),
  make(
    'pen-01mb2yznzka46aejv88v9za6db',
    'KKpBbeo',
    '메모 색을 유지하며 활동 시간표 섞기',
    'dashboard',
    '활동 시간표 예제를 바탕으로 메모마다 고유 색과 기울기를 지정해 위치를 바꿔도 유지한다.',
    '<section><b>월</b><b>화</b><b>수</b>' +
      ['종이접기', '그림', '산책', '독서', '악기', '체조']
        .map(
          (n, i) =>
            '<i style="--ink:hsl(' +
            (i * 51 + 15) +
            ' 85% 80%);--a:' +
            (i % 2 ? 3 : -3) +
            'deg">' +
            n +
            '</i>',
        )
        .join('') +
      '</section>',
    'section{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}i{background:var(--ink);color:#163040;padding:26px 0;transform:rotate(var(--a));font:600 15px system-ui;box-shadow:0 7px 5px #0002}',
    '시간표 섞기',
    `const board=stage.querySelector('section')
btn.onclick=()=>{
 const notes=[...board.querySelectorAll('i')]
 for(let i=notes.length-1;i>0;i--){
 const j=Math.floor(Math.random()*i)
 ;[notes[i],notes[j]]=[notes[j],notes[i]]
 }
 board.append(...notes)
 board.classList.add('shuffled')
}`,
    'section.shuffled',
  ),
  make(
    'pen-01mb2yzph973p98p27ggeza9f6',
    'NmgYBY',
    '글자 수와 반지름으로 원형 문구 배치하기',
    'text',
    '글자를 분리해 CSS 변수와 회전 변환으로 원 둘레에 배치하는 방식을 순수 JS로 구현했다.',
    '<div></div><input aria-label="원형 문구" maxlength="32" value="STUDIO • ORBIT • ">',
    'div{--r:min(27vw,18vh,112px);height:calc(2 * var(--r) + 48px);position:relative;color:#ffda95}i{position:absolute;top:50%;left:50%;font:700 clamp(14px,4vw,26px) system-ui;transform:translate(-50%,-50%) rotate(calc(1turn * var(--k) / var(--n))) translateY(calc(-1 * var(--r)));transition:transform .35s}.inner i{transform:translate(-50%,-50%) rotate(calc(1turn * var(--k) / var(--n))) translateY(calc(-.72 * var(--r))) rotate(180deg)}input{display:block;margin:auto;padding:10px;border:1px solid #91cabe;background:#183744;color:white;text-align:center;border-radius:10px;font:15px system-ui}',
    '안쪽으로 글자 돌리기',
    `const input=stage.querySelector('input'),ring=stage.querySelector('div')
input.oninput=()=>{
 const letters=Array.from(input.value)
 ring.style.setProperty('--n',letters.length)
 ring.replaceChildren(...letters.map((c,index)=>{
 const el=document.createElement('i')
 el.textContent=c;el.style.setProperty('--k',index)
 return el
 }))
}
input.oninput()
btn.onclick=()=>{btn.textContent=stage.classList.toggle('inner')?'바깥쪽으로 글자 돌리기':'안쪽으로 글자 돌리기'}`,
    'main.inner div',
  ),
]
