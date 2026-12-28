const base =
  '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif;color:#fcfaf1;background:#171928}main{display:grid;gap:16px;justify-items:center;width:min(88vw,580px);grid-template-columns:minmax(0,1fr)}button{background:transparent;color:inherit;border:1px solid currentColor;border-radius:32px;padding:11px 20px;font:inherit;cursor:pointer}button:focus-visible{outline:3px solid #f29e70;outline-offset:3px}'

export const examples = [
  {
    slug: 'pen-01maxtmx8c5j8ftg21kw7t2va1',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/QWVbzMX',
    title: '아래 모서리를 끌어 넓히는 스크롤 선택 목록',
    section: 'form',
    reason:
      'CSS In Real Life의 세로 크기 조절 사례를 바탕으로 여러 옵션을 한 번에 펼치거나 직접 높이를 조절해 선택하도록 만들었다.',
    html: '<main><strong>주말에 가볼 곳</strong><section aria-label="관심 장소"></section><button>목록 펼치기</button></main>',
    css:
      base +
      'body{background:#173d37}section{width:min(100%,400px);height:144px;min-height:96px;max-height:min(60vh,384px);resize:vertical;overflow:auto;border-radius:14px 14px 0 14px;background:#fff8e6;color:#263b33}label{display:flex;gap:14px;align-items:center;height:48px;padding:0 18px;cursor:pointer;border-bottom:1px solid #eee1cc}input{accent-color:#155f4a;width:20px;height:20px}label:has(:checked){background:#d4efac}',
    js: `const box=document.querySelector('section'),button=document.querySelector('button')
for(const place of ['호수 공원','야외 극장','유리 온실','미술관','수목원','도서관','전망대','천문대']){
 const line=document.createElement('label'),input=document.createElement('input')
 input.type='checkbox'
 input.checked=place==='야외 극장'
 line.append(input,place)
 box.append(line)
}
button.onclick=()=>{
 const open=box.clientHeight<Math.min(innerHeight*.6,384)-1
 box.style.height=open?'384px':'144px'
 box.scrollTop=0
}
new ResizeObserver(()=>{
 const full=box.clientHeight>=Math.min(innerHeight*.6,384)-1
 button.textContent=full?'목록 접기':'목록 펼치기'
 box.classList.toggle('full',full)
}).observe(box)`,
    expected: { selector: 'section.full label:last-child' },
  },
  {
    slug: 'pen-01maxtmy03rvg6b4pap2pezsx0',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/WNKbQOO',
    title: '격자에 그린 픽셀을 CSS 배경으로 변환하기',
    section: 'graphics',
    reason:
      'CSS In Real Life의 픽셀 아트 도구 설명에 따라 칸을 켜고 끌 때마다 그라디언트 위치와 CSS 출력을 함께 갱신한다.',
    html: '<main><button>색상 바꾸기</button><section aria-label="칸을 눌러 그림 편집"></section><pre tabindex="0" aria-label="생성된 CSS"></pre></main>',
    css:
      base +
      'section{display:grid;grid-template-columns:repeat(8,1fr);width:min(80vw,45vh,340px);aspect-ratio:1;background-color:#353b59}section button{border-radius:0;padding:0;border:1px solid #ffffff26}section button:hover{background:#fff4}pre{font:13px/1.5 monospace;background:#0d1123;color:#aff7dd;padding:12px;overflow:auto;width:100%;height:18vh;white-space:pre-wrap;overflow-wrap:anywhere;margin:0}',
    js: `const grid=document.querySelector('section'),palette=document.querySelector('button'),out=document.querySelector('pre')
const ink=new Set([11,12,18,19,20,21,25,26,28,29,30,33,34,35,36,38,41,42,43,44,45,46,50,51,52,53])
function render(){
 const color=grid.classList.contains('mint')?'#79f4cd':'#ff866d'
 const layers=Array.from(ink,i=>'linear-gradient('+color+' 0 100%) '+(i%8*100/7)+'% '+(Math.floor(i/8)*100/7)+'% / 12.5% 12.5% no-repeat')
 const bg=layers.concat('#353b59').join(',\\n')
 grid.style.background=bg
 out.textContent='background: '+bg+';'
 Array.from(grid.children).forEach((cell,i)=>cell.setAttribute('aria-pressed',String(ink.has(i))))
}
for(let i=0;i<64;i++){
 const cell=document.createElement('button')
 cell.setAttribute('aria-label','픽셀 '+(i+1))
 cell.onclick=()=>{if(ink.has(i))ink.delete(i);else ink.add(i);render()}
 grid.append(cell)
}
palette.onclick=()=>{grid.classList.toggle('mint');render()}
render()`,
    expected: { selector: 'section.mint[style]' },
  },
  {
    slug: 'pen-01maxtmyqkzdty64frttdxnhca',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/JjZgPzP',
    title: '글 방향을 바꿔 비교하는 논리 모서리와 고정 모서리',
    section: 'navigation',
    reason:
      'CSS In Real Life의 논리적 모서리 설명에 따라 RTL 전환 때 항목의 순서와 양 끝의 둥근 방향이 어떻게 달라지는지 비교한다.',
    html: '<main><strong>논리 방향</strong><div><span>01</span><span>02</span><span>03</span></div><strong>고정 방향</strong><div><span>01</span><span>02</span><span>03</span></div><button>오른쪽부터 읽기</button></main>',
    css:
      base +
      'body{background:#321d4c}div{display:flex;width:100%;gap:4px}span{flex:1;text-align:center;background:#a3e6dd;color:#231d36;font:bold 24px/3 monospace;transition:border-radius .3s}span:nth-child(2){background:#ffd480}span:last-child{background:#f38474}div:first-of-type span:first-child{border-start-start-radius:42px;border-end-start-radius:42px}div:first-of-type span:last-child{border-start-end-radius:42px;border-end-end-radius:42px}div:last-of-type span:first-child{border-radius:42px 0 0 42px}div:last-of-type span:last-child{border-radius:0 42px 42px 0}',
    js: `const button=document.querySelector('button')
button.onclick=()=>{
 const rtl=document.querySelector('div').dir!=='rtl'
 document.querySelectorAll('div').forEach(row=>row.dir=rtl?'rtl':'ltr')
 button.textContent=rtl?'왼쪽부터 읽기':'오른쪽부터 읽기'
}`,
    expected: { selector: 'div:first-of-type[dir="rtl"] span:first-child' },
  },
  {
    slug: 'pen-01maxtmz946h2h7bvzdz40t8zh',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/LYrLvWQ',
    title: '시스템 색상 설정에 따라 바뀌는 낮과 밤의 풍경',
    section: 'image',
    reason:
      'CSS In Real Life의 색상 설정별 사진 선택 기법을 외부 사진 대신 두 개의 독립적인 SVG 풍경으로 만들고 반대 테마도 확인할 수 있게 했다.',
    html: '<main><svg viewBox="0 0 500 300" role="img" aria-label="산과 호수"><g class="day"><rect width="500" height="300" fill="#ffcc8b"/><circle cx="356" cy="104" r="57" fill="#fff7cc"/><path fill="#d9705a" d="M0 177L130 48L292 174L400 130L500 191V300H0Z"/><path fill="#226e75" d="M0 174L89 137L222 208L500 162V300H0Z"/></g><g class="night"><rect width="500" height="300" fill="#262357"/><path fill="#ffeebe" d="M130 38a44 44 0 1 0 42 67a49 49 0 0 1-42-67"/><path stroke="#fff" stroke-width="4" stroke-linecap="round" d="M43 85h1M210 33h1M261 122h1M351 71h1M420 55h1M458 115h1"/><path fill="#665797" d="M0 186L192 144L243 165L355 92L500 187V300H0Z"/><path fill="#101741" d="M0 194L171 173L259 201L397 151L500 194V300H0Z"/></g><path fill="#99dbea" opacity=".45" d="M0 209H500V300H0Z"/><path stroke="#fff" opacity=".55" stroke-width="4" d="M86 248H170M216 277H273M281 233H398"/></svg><button>반대 테마 보기</button></main>',
    css:
      base +
      'svg{width:100%;max-height:55vh;border-radius:22px}g{transition:opacity .35s}.night,.invert .day{opacity:0}.invert .night{opacity:1}@media(prefers-color-scheme:dark){.night,.invert .day{opacity:1}.invert .night,.day{opacity:0}}',
    js: `const button=document.querySelector('button')
button.onclick=()=>{button.textContent=document.querySelector('svg').classList.toggle('invert')?'시스템 설정으로 복귀':'반대 테마 보기'}`,
    expected: { selector: 'svg.invert' },
  },
  {
    slug: 'pen-01maxtmzv4k2qhm3hevjzvq9md',
    canonicalUrl: 'https://codepen.io/thebabydino/pen/gOpMeWv',
    title: '위에서 아래로 작아지는 다색 망점 인쇄 패턴',
    section: 'background',
    reason:
      'CSS In Real Life가 소개한 Ana Tudor의 다색 하프톤 기법에서 착안해 점 크기의 세로 변화와 인쇄 밀도를 조절하는 실험을 만들었다.',
    html: '<main><section aria-label="망점 인쇄 패턴"></section><button>망점 간격 좁히기</button></main>',
    css:
      base +
      'body{background:#f7edd7;color:#39342a}section{width:100%;height:min(53vh,390px);display:grid;grid-template-rows:repeat(16,1fr)}i{background:radial-gradient(circle closest-side,currentColor var(--r),transparent calc(var(--r) + 6%)) center / 34px 100% repeat-x}i:nth-child(even){background-position:calc(50% + 17px) center}.fine i{background-size:16px 100%}.fine i:nth-child(even){background-position:calc(50% + 8px) center}',
    js: `const print=document.querySelector('section'),button=document.querySelector('button')
for(let i=0;i<16;i++){
 const row=document.createElement('i')
 row.style.color='hsl('+(335-i*11)+' 72% 42%)'
 row.style.setProperty('--r',(94-i*5)+'%')
 print.append(row)
}
button.onclick=()=>{button.textContent=print.classList.toggle('fine')?'망점 간격 넓히기':'망점 간격 좁히기'}`,
    expected: { selector: 'section.fine i:last-child' },
  },
  {
    slug: 'pen-01maxtn0jnewq9ztpsctt067zd',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/QWmPGqL',
    title: '캐스케이드 레이어로 카드 배치 우선순위 바꾸기',
    section: 'card',
    reason:
      'CSS In Real Life의 레이어 사례처럼 같은 폭에서 나중에 선언한 기본 규칙이 컨테이너 쿼리를 덮어쓰는 경우와 기본 규칙을 하위 레이어에 둔 경우를 비교한다.',
    html: '<main><section><article><i></i><div><small>01 / RIDGE</small><h2>능선 산책</h2></div></article><article><i></i><div><small>02 / SHORE</small><h2>해안 탐방</h2></div></article></section><button>기본 스타일을 레이어에 넣기</button></main>',
    css:
      base +
      'body{background:#273c4d}section{width:min(100%,420px);container-type:inline-size;display:grid;gap:15px}article{display:grid;background:#fdf1dc;color:#263242;border-radius:18px;overflow:hidden;align-items:center}i{height:min(14vh,104px);background:linear-gradient(145deg,transparent 50%,#36495f 51%),linear-gradient(45deg,#cd7153 52%,#f7b567 53%)}article+article i{background:repeating-radial-gradient(ellipse at center top,#237688 0 15%,#91d4bc 16% 23%)}div{padding:14px}h2{margin:3px 0;font-size:20px}@container(min-width:240px){article{grid-template-columns:43% 1fr}}:where(section:not(.layered)) article{grid-template-columns:1fr}@layer defaults{article{grid-template-columns:1fr}}',
    js: `const cards=document.querySelector('section'),button=document.querySelector('button')
button.onclick=()=>{button.textContent=cards.classList.toggle('layered')?'레이어 밖에서 덮어쓰기':'기본 스타일을 레이어에 넣기'}`,
    expected: { selector: 'section.layered article:nth-child(2)' },
  },
]
