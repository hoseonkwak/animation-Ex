const base = `
*{box-sizing:border-box}
body{display:grid;place-items:center;min-height:100vh;margin:0;background:#162037;color:#fff9e8;font:16px system-ui,sans-serif}
main{text-align:center;width:min(86vw,450px)}
button{border:1px solid currentColor;border-radius:22px;padding:10px 18px;cursor:pointer;font:inherit;color:inherit;background:transparent;margin-top:22px}
button:focus-visible{outline:3px solid #ef8b53;outline-offset:4px}
svg{display:block;width:100%}`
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
    canonicalUrl:
      'https://codepen.io/' + (id === 'vYGdBNo' ? 'amit_sheen' : 'michellebarker') + '/pen/' + id,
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
const track = 'M 20 50 C 20 -3 243 -3 243 50 C 243 102 20 102 20 50'
const runner =
  '<div><svg viewBox="0 0 263 100"><path d="' +
  track +
  '" stroke="#286763" fill="none" stroke-width="2" stroke-dasharray="5 5"/></svg><i></i></div>'
export const examples = [
  make(
    'pen-01mb2yz9zr13hfzmdgqywjgg7g',
    'vYGdBNo',
    '계단을 뛰어오르는 입체 활자',
    'text',
    '3D 변환 글이 소개한 Amit Sheen의 계단을 오르는 글자를 직접 그린 계단과 순차 점프로 표현한다.',
    '<svg viewBox="0 0 368 210">' +
      [...'CLIMB']
        .map(
          (letter, i) =>
            '<g transform="translate(' +
            (12 + i * 55) +
            ' ' +
            (175 - 28 * i) +
            ')"><path fill="#da644a" d="M0 0h55v32H0z"/><path fill="#993933" d="M55 0l32 -17v32l-32 17z"/><path fill="#ffb866" d="M0 0l32 -17h55L55 0z"/><text style="--n:' +
            i +
            '" x="24" y="-7">' +
            letter +
            '</text></g>',
        )
        .join('') +
      '<path fill="#ffb866" d="M287 35l32 -17h40l-32 17z"/></svg>',
    `text{font:bold 42px system-ui;fill:#fff3c6;transition:transform .4s}
.changed text{animation:hop .55s calc((4 - var(--n)) * .09s) ease-in-out both}
@keyframes hop{0%{transform:translate(0,0)}45%{transform:translate(24px,-53px) rotate(-9deg)}100%{transform:translate(55px,-28px)}}`,
    '한 칸씩 오르기',
    '처음으로',
    'svg g:first-child text',
  ),
  make(
    'pen-01mb2yzaqgf7t1r8pw4vbsttrn',
    'bGNamvP',
    '경로를 따르는 회전과 고정 각도 비교',
    'graphics',
    'offset-rotate 예제에서 소개한 두 물체의 방향 차이를 같은 궤도와 속도로 비교한다.',
    '<small>자동 회전</small>' +
      runner +
      '<small>아래 궤도 · <output>자동 회전</output></small>' +
      runner,
    `body{background:#e5f4e7;color:#153935}div{position:relative;width:263px;margin:auto}i{position:absolute;left:0;top:0;offset-path:path("${track}");width:39px;height:26px;background:#116665;clip-path:polygon(0 0,100% 50%,0 100%,25% 50%);animation:orbit 4s linear infinite;offset-rotate:auto}div:last-of-type i{background:#c95524}.changed div:last-of-type i{offset-rotate:0deg}.changed div:last-of-type{background:#bce8d9;border-radius:10px}@keyframes orbit{to{offset-distance:100%}}`,
    '아래 방향 고정',
    '함께 회전',
    'div:last-of-type i',
    '',
    "panel.querySelector('output').textContent=active?'각도 고정':'자동 회전'",
  ),
  make(
    'pen-01mb2yzbfkfp34zhx1b2yhqe8c',
    'yLjExeW',
    '마스크와 점 간격으로 만드는 인쇄 무늬',
    'background',
    '망점 탐색기에서 소개한 방사형과 원뿔형 마스크를 교체하고 CSS 변수로 점 간격을 조절한다.',
    '<section><i></i></section><label>망점 간격 <input type="range" value="16" min="8" max="34"></label>',
    `body{background:#fff3d7;color:#602541}section{position:relative;overflow:hidden;border-radius:18px;height:min(46vh,300px);background:white;filter:contrast(14);mix-blend-mode:multiply}i{display:block;height:100%;background:radial-gradient(circle,#47042d 4%,#ff9ea0 51%,white 70%) center/var(--gap,16px) var(--gap,16px);mask-image:radial-gradient(closest-side,black,transparent 155%)}.changed i{mask-image:repeating-conic-gradient(black,transparent 36deg,black 72deg)}label{display:block;margin-top:18px}input{vertical-align:middle;accent-color:#9e2259}`,
    '부채꼴로 바꾸기',
    '방사형으로 바꾸기',
    'section i',
    "panel.querySelector('input').oninput=e=>panel.style.setProperty('--gap',e.target.value+'px')",
  ),
  make(
    'pen-01mb2yzc79k8zxspwz0sjappe3',
    'oNoBaPE',
    '높이를 지정하면 달라지는 가로세로 비율',
    'card',
    'aspect-ratio 설명처럼 너비만 지정한 카드와 높이까지 고정한 카드의 실제 치수를 비교한다.',
    '<section><div>3 / 2</div><output></output></section><label>너비 <input type="range" min="145" max="280" value="255"></label>',
    `body{background:#133341}section{height:230px;display:grid;justify-items:center;align-content:center;gap:14px}div{width:var(--w,255px);aspect-ratio:3/2;display:grid;place-items:center;font-size:28px;background:linear-gradient(135deg,#8be1b8 49%,#f7df8d 49%);color:#153742;border-radius:14px}.changed div{height:92px}label{display:block}input{accent-color:#8be1b8;vertical-align:middle}`,
    '높이를 92px로 고정',
    '높이를 자동으로',
    'section div',
    `const card=panel.querySelector('div')
new ResizeObserver(()=>{panel.querySelector('output').textContent=card.offsetWidth+' × '+card.offsetHeight+' px'}).observe(card)
panel.querySelector('input').oninput=e=>panel.style.setProperty('--w',e.target.value+'px')`,
  ),
  make(
    'pen-01mb2yzcrqwbm4s3vckj5pqfc4',
    'ZEKwzQm',
    '물결 모양 마스크로 드러나는 줄무늬',
    'graphics',
    '움직이는 요소를 마스크로 쓰는 사례를 SVG 파동의 반복 이동으로 재구성했다.',
    '<svg viewBox="0 0 360 236"><defs><mask id="tide"><path fill="white" d="M-120 96q30 -50 60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0V250H-120Z"/></mask><pattern id="ink" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="18" height="18" fill="#80dbe0"/><rect width="9" height="18" fill="#169d91"/></pattern></defs><circle cx="180" cy="118" r="116" fill="#fcad66"/><circle cx="180" cy="118" r="116" mask="url(#tide)" fill="url(#ink)"/></svg>',
    `mask path{animation:flow 2s linear infinite;transition:translate .33s}.changed mask path{translate:0 65px}@keyframes flow{to{transform:translateX(120px)}}`,
    '수위 낮추기',
    '수위 높이기',
    'svg circle:last-child',
  ),
  make(
    'pen-01mb2yzdabm160t8w2k99d3pqh',
    'ZEeYPbK',
    '다각형과 사다리꼴로 조합하는 종이 인형',
    'graphics',
    '생성형 종이 인형 예제의 도형 선택 방식을 토대로 몸통과 팔 각도, 색을 조합해 매번 다른 세 인형을 그린다.',
    '<svg viewBox="0 0 360 184"></svg>',
    `body{background:#fbeccb;color:#29203a}svg>g{transform-box:fill-box;transform-origin:center;animation:cut .3s ease-out}@keyframes cut{from{opacity:0;transform:translateY(20px) rotate(10deg)}}`,
    '새 조합 만들기',
    '다시 만들기',
    'svg>g:first-child',
    `let turn=0
function generate(){
 panel.querySelector('svg').innerHTML=[0,1,2].map((index)=>{
 const x=60+index*120
 const n=(index+turn)%3
 const arm=45+Math.round(Math.random()*66)
 const shape=['-34,55 34,55 44,136 -44,136','0,45 45,78 28,133 -28,133 -45,78','-42,58 42,58 24,135 -24,135'][n]
 return '<g><g transform="translate('+x+' 0)"><path d="M-25 79L-51 '+arm+'M25 79L51 '+arm+'M-16 125v37h-13M16 125v37h13" stroke="#352439" stroke-width="7" fill="none"/><polygon points="'+shape+'" fill="'+['#f07150','#358c80','#dfab27'][n]+'"/><circle cx="0" cy="35" r="26" fill="#f7af7e"/><path d="M-9 31v5M9 31v5M-5 44q5 5 10 0" fill="none" stroke="#352439" stroke-width="4"/></g></g>'
 }).join('')
 turn++
}
generate()`,
    'generate()',
  ),
]
