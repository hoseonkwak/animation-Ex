const paper = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:15px/1.65 system-ui,sans-serif;background:var(--paper);color:var(--ink)}
main{width:min(90vw,620px);padding:22px 0}header{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid;padding-bottom:12px}small{font:700 12px monospace;letter-spacing:.12em}
button{font:600 14px system-ui;background:var(--ink);color:var(--paper);border:none;padding:10px 18px;border-radius:30px;cursor:pointer}
h1{font:italic 700 clamp(38px,8vw,74px)/1 Georgia,serif;letter-spacing:-.05em;margin:18px 0}article{display:flow-root;text-align:justify;min-height:260px}i{display:block;float:left;background:var(--spot)}`

function study(slug, id, title, reason, heading, control, reset, copy, css) {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/undeadinstitute/pen/' + id,
    title,
    reason,
    section: 'text',
    html:
      '<main><header><small>TYPE / FIELD</small><button aria-pressed="false">' +
      control +
      '</button></header><h1>' +
      heading +
      '</h1><article><i aria-hidden="true"></i>' +
      copy +
      '</article></main>',
    css: paper + css,
    js: `const button=document.querySelector('button')
button.onclick=()=>{
 const active=document.querySelector('article').classList.toggle('changed')
 button.setAttribute('aria-pressed',String(active))
 button.textContent=active?'${reset}':'${control}'
}`,
    expected: { selector: 'article.changed i' },
  }
}

export const examples = [
  study(
    'pen-01makexm91tz5t7sjd99n8b6b8',
    'MRKpax',
    '여백이 커지며 글줄을 밀어내는 원',
    'DEV의 CSS Shapes 글에서 작은 원의 shape-margin을 늘려 문단을 밀어내는 동작을 확인했다.',
    'Breathing room',
    '여백 넓히기',
    '여백 좁히기',
    '원 주변의 여백도 하나의 모양이 됩니다. 작은 점의 크기는 그대로 두고 주위에 투명한 띠를 둘렀습니다. 띠가 두꺼워지면 가장 가까이 있던 글자가 먼저 움직입니다. 한 줄에 머무르던 문장은 다음 줄로 넘어가고, 멀리 있던 줄까지 천천히 자리를 바꿉니다. 다시 여백을 줄이면 글자들은 원래 있던 자리로 돌아옵니다. 점과 글자 사이에 생기는 가장 짧은 거리를 따라가 보세요. 둥근 외곽선을 따라 빈 공간이 한 겹씩 차오릅니다.',
    `body{--paper:#f8e8cd;--ink:#422118;--spot:#e95327}i{width:44%;height:250px;background:radial-gradient(circle at 30% 46%,var(--spot) 23px,transparent 24px);shape-outside:circle(24px at 30% 46%);shape-margin:8px;transition:shape-margin 1.1s ease-in-out}.changed i{shape-margin:84px}`,
  ),
  study(
    'pen-01makexmtnewxf29j9pst8cscy',
    'NmxpJm',
    '문단을 가르며 내려가는 구체',
    'DEV의 CSS Shapes 글에서 구체와 줄바꿈 경계를 함께 아래로 움직이는 예시를 확인했다.',
    'Gravity',
    '아래로 이동',
    '위로 이동',
    '아주 작은 물방울 하나가 고요한 수면을 뚫고 여행을 시작합니다. 물방울은 은빛으로 반짝이며 얕은 곳의 빛을 모읍니다. 둥근 가장자리에 닿은 문장이 길을 내어 주고, 물방울이 지나간 자리에는 곧 다른 글자들이 들어옵니다. 아래로 내려갈수록 빛은 점점 적어집니다. 물살의 방향이 바뀌는 곳에서 잠시 멈춰 위를 올려다봅니다. 처음 지나온 수면이 이제는 아주 먼 하늘처럼 보입니다. 다시 빛을 따라 위쪽으로 올라갈 차례입니다.',
    `body{--paper:#092c42;--ink:#e4fbff;--spot:#08bbc9}i{width:104px;height:104px;border-radius:50%;background:radial-gradient(circle at 33% 26%,white,var(--spot) 31%,#2461a2 75%);shape-outside:circle(52px at 52px 52px) border-box;shape-margin:9px;transition:margin-top 1.3s cubic-bezier(.4,0,.6,1)}.changed i{margin-top:138px}`,
  ),
  study(
    'pen-01makexnb7z2ppwsr0sbp7h77s',
    'YMzXQq',
    '글줄을 따라 변형되는 다각형',
    'DEV의 CSS Shapes 글에서 꼭짓점 수를 유지해 두 다각형 사이를 연속으로 전환하는 설명을 확인했다.',
    'Folded paper',
    '모양 바꾸기',
    '처음 모양',
    '종이의 모서리 네 곳에 작은 표시를 합니다. 위쪽 점은 안으로 당기고 아래쪽 점은 바깥으로 밀어 봅니다. 가파른 비탈 같았던 한쪽 가장자리가 반대 방향으로 기울어집니다. 글줄의 시작점을 차례로 이어 보면 접힌 종이의 윤곽이 나타납니다. 종이의 색과 문단의 모양을 정하는 경계는 같은 속도로 움직입니다. 같은 수의 꼭짓점이 하나씩 짝을 이루면 모양이 바뀌는 동안에도 선은 끊어지지 않습니다. 움직임을 되돌려 두 형태의 차이를 비교해 보세요.',
    `body{--paper:#e3e8fa;--ink:#202354;--spot:#5642cc}i{float:right;width:43%;height:229px;background:repeating-linear-gradient(60deg,var(--spot) 0 10px,#322892 10px 15px);--edge:polygon(0 0,100% 0,100% 100%,85% 100%);clip-path:var(--edge);shape-outside:var(--edge);shape-margin:10px;transition:clip-path 1s,shape-outside 1s}.changed i{--edge:polygon(85% 0,100% 0,100% 100%,0 100%)}`,
  ),
]
