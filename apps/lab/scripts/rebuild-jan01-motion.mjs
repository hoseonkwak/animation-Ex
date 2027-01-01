const base = `*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;background:#11263b;color:#f2f7fd;font:16px system-ui,sans-serif}
main{width:min(88vw,496px);text-align:center}
button{font:inherit;background:transparent;border:1px solid currentColor;color:inherit;border-radius:26px;padding:11px 20px;margin-top:24px;cursor:pointer}
button:focus-visible{outline:3px solid #ffc353;outline-offset:3px}
output{display:block;margin-top:16px;font:14px monospace}
`
function make(
  slug,
  id,
  title,
  section,
  reason,
  content,
  css,
  start,
  end,
  selector,
  change = '',
  owner = 'michellebarker',
) {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/' + owner + '/pen/' + id,
    title,
    section,
    reason: 'CSS In Real Life의 ' + reason,
    html: '<main>' + content + '<button aria-pressed="false">' + start + '</button></main>',
    css: base + css,
    js: `const stage=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const active=stage.classList.toggle('changed')
 btn.setAttribute('aria-pressed',String(active))
 btn.textContent=active?'${end}':'${start}'
 ${change}
}`,
    expected: { selector: 'main.changed ' + selector },
  }
}
const tracks = `section{position:relative;display:grid;grid-template-columns:repeat(var(--cols),1fr);background:repeating-linear-gradient(90deg,#274965 0 calc(100% / var(--cols) - 2px),transparent 0 calc(100% / var(--cols)));padding:14px 0;row-gap:12px}
b{padding:16px 0;background:#ffb59a;border-radius:7px;color:#152b40}
b+b{background:#64d6bd}`
export const examples = [
  make(
    'pen-01mb84rjmmdrxm4cbjs70r3akh',
    'yGzWme',
    '제목을 기준으로 설명과 사진의 겹침 위치 바꾸기',
    'card',
    '복합 그리드 사례에서 이름 붙인 행을 전환해 제목 위와 아래에 본문을 놓는 구성을 재현했다.',
    '<section><div></div><h2>겨울의 능선</h2><p>첫눈이 내린 숲을 지나<br>따뜻한 산장에 닿는 길</p></section>',
    `section{display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:[copy] auto 14px [headline] auto 14px 72px;align-items:center}
.changed section{grid-template-rows:72px 14px [headline] auto 14px [copy] auto}
div{grid-column:1/7;grid-row:1/-1;align-self:stretch;border-radius:14px;background:radial-gradient(circle at 32% 22%,#fff2af 0 8%,transparent 8.5%),linear-gradient(142deg,transparent 59%,#376580 59.5%),linear-gradient(38deg,#90bdcd 47%,transparent 47.5%),#f0a183}
h2{grid-column:4/-1;grid-row:headline;background:#fff4db;color:#183d55;padding:16px 0;margin:0;font-size:clamp(20px,5vw,32px)}p{grid-column:7/-1;grid-row:copy;margin:0;font-size:clamp(11px,3.2vw,15px);line-height:1.75}`,
    '제목 아래로 옮기기',
    '제목 위로 옮기기',
    'section p',
  ),
  make(
    'pen-01mb84rk374trampcb6z1ts7fg',
    'RqZqQJ',
    'RGB 채널별로 비교하는 흑백 풍경',
    'image',
    'SVG 흑백 필터 글을 바탕으로 같은 그림에 단일 채널을 세 번 배분하는 색 행렬을 각각 적용한다.',
    '<svg viewBox="0 0 360 160" role="img" aria-label="세 채널로 비교할 석양 풍경"><defs><g id="scene"><rect width="110" height="160" fill="#51abf9"/><circle cx="36" cy="47" r="25" fill="#ff5533"/><path d="M0 98L80 50L110 81V160H0Z" fill="#62dd7c"/><path d="M0 95L110 129V160H0Z" fill="#32265b"/></g>' +
      ['1 0 0', '0 1 0', '0 0 1']
        .map(
          (v, i) =>
            '<filter id="f' +
            i +
            '" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="' +
            (v + ' 0 0 ').repeat(3) +
            '0 0 0 1 0"/></filter>',
        )
        .join('') +
      '</defs>' +
      [0, 1, 2]
        .map((i) => '<use href="#scene" x="' + i * 125 + '" style="--tone:url(#f' + i + ')"/>')
        .join('') +
      '</svg><div><b>R</b><b>G</b><b>B</b></div>',
    'svg{display:block;width:100%}.changed use{filter:var(--tone)}div{display:flex;justify-content:space-around;margin-top:14px}',
    '채널별 흑백 비교',
    '색상 복원',
    'div b:first-child',
  ),
  make(
    'pen-01mb84rkhb7e43p9ta7kbhz2cf',
    'ReLYwp',
    '열 수와 무관하게 오른쪽 여백을 유지하는 음수 그리드 선',
    'dashboard',
    '음수 그리드 선 예제에서 끝선을 오른쪽부터 지정해 두 블록의 여백을 고정한다.',
    '<section><b>−2</b><b>−4</b></section><output>8열</output>',
    tracks +
      'section{--cols:8}.changed section{--cols:12}b{grid-row:1;grid-column:span 3 / -2}b+b{grid-row:2;grid-column:span 2 / -4}',
    '12열로 펼치기',
    '8열로 되돌리기',
    'section b:last-child',
    "stage.querySelector('output').textContent=active?'12열':'8열'",
  ),
  make(
    'pen-01mb84rkw5544qhdax6xeqxm9r',
    'xajVqz',
    '첫 블록의 끝선을 따라 이동하는 두 번째 블록',
    'dashboard',
    '상대 열 배치를 참고해 첫 블록의 끝선에서 두 칸 뒤에 다음 블록을 놓는다.',
    '<section><b>A</b><b>B</b></section><output>A 끝선 4 · B 시작선 6</output>',
    tracks +
      'section{--cols:12;--stop:4;min-height:144px;align-items:center}.changed section{--stop:8}b{grid-column:1/var(--stop)}b+b{grid-column:calc(var(--stop) + 2)/-1}',
    'A 늘리기',
    'A 줄이기',
    'section b:last-child',
    "stage.querySelector('output').textContent=active?'A 끝선 8 · B 시작선 10':'A 끝선 4 · B 시작선 6'",
  ),
  make(
    'pen-01mb84rmaa66j61yfez11gwz9b',
    'xzyrGa',
    '원형 그림의 윤곽을 따라 흐르는 문단',
    'text',
    '실험적 레이아웃 글에서 Mandy Michael의 예제로 소개한 shape-outside 기법으로 그림 주변의 줄 배치를 비교한다.',
    '<article><i></i>푸른 행성의 밤은 낮보다 조금 더 길다. 그곳에서는 해가 지고도 한참 동안 바다 위에 산호색 빛이 남는다. 바닷가에 나란히 앉은 관측자들은 새벽이 올 때까지 별자리를 그렸다. 오늘 발견한 작은 별에는 아직 이름이 없다.</article>',
    'article{display:flow-root;text-align:left;line-height:1.8;font-size:clamp(15px,3.5vw,18px)}i{float:left;width:46%;aspect-ratio:1;margin-right:12px;border-radius:50%;background:radial-gradient(circle at 30% 20%,#ffcf94,transparent 55%),repeating-linear-gradient(24deg,#f07f72 0 13px,#9d5887 14px 30px,#502e72 30px 40px)}.changed i{shape-outside:circle(50%) border-box;shape-margin:8px}',
    '원형으로 감싸기',
    '사각 영역으로 감싸기',
    'article i',
    '',
    'mandymichael',
  ),
]
