const base =
  '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif;color:#16374b;background:#f2f5f8}main{width:min(88vw,540px)}small{font:700 12px monospace;letter-spacing:.14em}button{display:block;border:0;cursor:pointer;font:600 15px system-ui;color:white;background:#16374b;padding:13px 20px;border-radius:9px;margin:22px auto 0}button:focus-visible{outline:3px solid #e66837;outline-offset:4px}'

export const examples = [
  {
    slug: 'pen-01mav563xkj3my6rv7jyh9vjsq',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/jEErGyy',
    title: '자바스크립트 팔레트를 CSS 변수로 바꾸는 테마 차트',
    section: 'dashboard',
    reason:
      'CSS In Real Life의 중첩 색상 객체를 CSS 변수로 변환하는 설명에 따라 두 가상 팔레트의 기본색과 변형색을 차트에 적용한다.',
    html: '<main><section><small>WEEKLY / 07</small><h2>요일별 산책 거리</h2><div><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><output></output></section><button>다른 팔레트 적용</button></main>',
    css:
      base +
      'section{border-radius:22px;padding:26px;background:var(--sky-mist);color:var(--sky-ink);transition:background .3s,color .3s}h2{margin:8px 0 24px}div{display:flex;height:min(25vh,160px);gap:3%;align-items:end;margin-bottom:20px}i{flex:1;background:var(--sky);border-radius:8px 8px 0 0;transition:background .3s}i:last-child{background:var(--sky-ink)}output{font:14px monospace}',
    js: `const palettes=[{sky:{DEFAULT:'#3577c7',mist:'#dceaff',ink:'#163560'}},{sky:{DEFAULT:'#e05638',mist:'#ffe3d1',ink:'#7b251f'}}]
const section=document.querySelector('section')
document.querySelectorAll('i').forEach((bar,i)=>bar.style.height=[62,45,89,68,93,78,39][i]+'%')
function apply(index) {
 for(const [group,colors] of Object.entries(palettes[index])){
   for(const [tone,value] of Object.entries(colors)){
     const key='--'+group+(tone==='DEFAULT'?'':'-'+tone)
     section.style.setProperty(key,value)
   }
 }
 section.dataset.palette=index
 section.querySelector('output').textContent='--sky: '+section.style.getPropertyValue('--sky')
}
apply(0)
document.querySelector('button').onclick=()=>apply(1-Number(section.dataset.palette))`,
    expected: { selector: 'section[data-palette="1"] output' },
  },
  {
    slug: 'pen-01mav564e2s1mv9j5yp80e9cch',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/pvzKVzK',
    title: 'GeoJSON 좌표를 SVG 지도로 변환하고 구역 선택하기',
    section: 'graphics',
    reason:
      'CSS In Real Life의 설명처럼 GeoJSON 데이터를 정적 SVG 경로로 투영한다. 가상 구역 세 곳의 좌표를 직접 정의해 관심 구역을 바꾸며 확인한다.',
    html: '<main><small>GEOJSON / SVG</small><svg viewBox="0 0 320 210" role="img" aria-label="가상의 섬 지도"></svg><output aria-live="polite"></output><button>다음 구역 선택</button></main>',
    css:
      base +
      'body{background:#122941;color:white}svg{display:block;margin:16px auto;width:100%;max-height:44vh;border-radius:18px;background:#203f5a}path{fill:#72cbb7;stroke:#203f5a;stroke-width:4;stroke-linejoin:round;transition:fill .28s}path.active{fill:#ffbe52}button{background:#fbf2dc;color:#122941}output{display:block;text-align:center;font-weight:700}',
    js: `const svg=document.querySelector('svg')
const polygons=[
 [[1,7],[8,16],[17,15],[14,10],[9,7],[6,1],[1,7]],
 [[17,15],[23,16],[29,10],[20,7],[14,10],[17,15]],
 [[14,10],[20,7],[29,10],[25,3],[15,1],[9,7],[14,10]]
]
const geo={type:'FeatureCollection',features:polygons.map((ring,index)=>({
 type:'Feature',geometry:{type:'Polygon',coordinates:[ring]},properties:{name:['서쪽 습지','북쪽 고원','남쪽 해안'][index]}
}))}
for(const feature of geo.features){
 const shape=document.createElementNS(svg.namespaceURI,'path')
 const points=feature.geometry.coordinates[0].map(([x,y])=>[x*10+10,190-y*10].join(','))
 shape.setAttribute('d','M'+points.join('L')+'Z')
 svg.append(shape)
}
let selected=0
function show(){
 Array.from(svg.children).forEach((shape,i)=>shape.classList.toggle('active',selected===i))
 document.querySelector('output').textContent=geo.features[selected].properties.name
}
document.querySelector('button').onclick=()=>{selected=(selected+1)%geo.features.length;show()}
show()`,
    expected: { selector: 'svg path.active:nth-child(2)' },
  },
  {
    slug: 'pen-01mav564tj85v2rf7nxgv4s92y',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/pomWryN',
    title: '본문 양옆에서 인용 위치를 따라가는 다중 앵커 주석',
    section: 'text',
    reason:
      'CSS In Real Life의 다중 앵커 예제처럼 가로 위치는 글 상자에, 세로 위치는 각각의 인용 표시와 맞춘다. 문단을 펼쳐 줄이 밀릴 때 주석의 이동을 확인한다.',
    html: '<main><article><small>FIELD NOTES</small><h2>봄의 기록</h2><div>하루 사이 숲의 빛이 달라졌다.</div><p hidden>잔설이 녹자 작은 물길이 드러났다. 계곡에는 새소리가 울렸다.</p><div><b>①</b> 능선에 새싹이 돋았다.</div><div><b>②</b> 호숫가에 꽃이 피었다.</div></article><aside>① 산길</aside><aside>② 호수</aside><button>중간 문단 펼치기</button></main>',
    css:
      base +
      'body{background:#f7efdb;color:#314c40}main{position:relative;width:min(94vw,650px)}article{anchor-name:--paper;background:#fffdf6;width:calc(100% - 130px);margin:auto;padding:clamp(10px,3vw,25px);line-height:1.65;font-size:clamp(14px,3vw,17px);word-break:keep-all}h2{margin:5px 0 10px}div+div,p+div{margin-top:20px}b{display:inline-block;anchor-name:--one}div:last-child b{anchor-name:--two}aside{position:absolute;top:anchor(--one top);right:anchor(--paper left);background:#325d4b;color:white;padding:5px 7px;font-size:13px}aside+aside{top:anchor(--two top);left:anchor(--paper right);right:auto;background:#215e87}button{background:#325d4b}',
    js: `const p=document.querySelector('p'),button=document.querySelector('button')
if(!CSS.supports('top:anchor(--one top)')){
 const article=document.querySelector('article')
 const place=()=>document.querySelectorAll('aside').forEach((label,i)=>{
  label.style.top=article.querySelectorAll('b')[i].offsetTop+'px'
  if(i)label.style.left=(article.offsetLeft+article.offsetWidth)+'px'
  else label.style.right=(article.offsetParent.clientWidth-article.offsetLeft)+'px'
 })
 new ResizeObserver(place).observe(article)
}
button.onclick=()=>{p.hidden=!p.hidden;button.textContent=p.hidden?'중간 문단 펼치기':'중간 문단 접기'}`,
    expected: { selector: 'article p:not([hidden])' },
  },
  {
    slug: 'pen-01mav565kbfxv967hx3z4k8mr9',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/zYbOjBz',
    title: '같은 세로 가운데 정렬에서 달라지는 Flex와 Grid의 너비',
    section: 'card',
    reason:
      'CSS In Real Life의 세로 정렬 설명에서 flex 항목의 콘텐츠 폭과 grid 항목의 열 채우기 차이를 비교한다.',
    html: '<main><small>ALIGN-ITEMS / CENTER</small><h2>Flex</h2><section><strong>가운데 정렬</strong></section><button>Grid로 비교</button></main>',
    css:
      base +
      'body{background:#e3e4fb;color:#323164}section{display:flex;align-items:center;height:min(240px,40vh);background:linear-gradient(#fff 49.5%,#a8a6d4 49.5% 50.5%,#fff 50.5%);border:2px dashed #7876ad;border-radius:12px;padding:12px}section.grid{display:grid}strong{background:#5047b6;color:white;border-radius:7px;padding:20px;text-align:center}button{background:#35316e}',
    js: `const button=document.querySelector('button')
button.onclick=()=>{
 const grid=document.querySelector('section').classList.toggle('grid')
 document.querySelector('h2').textContent=grid?'Grid':'Flex'
 button.textContent=grid?'Flex로 비교':'Grid로 비교'
}`,
    expected: { selector: 'section.grid strong' },
  },
  {
    slug: 'pen-01mav5663k8bhhzef01ps8gdmx',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/qBgMmMb',
    title: '그리드 배치를 밀어내는 빈 셀 찾아 숨기기',
    section: 'gallery',
    reason:
      'CSS In Real Life의 빈 요소 디버깅 설명을 따라 :empty에 윤곽선을 표시하고 빈 칸을 숨겼을 때의 그리드 배치를 비교한다.',
    html: '<main><small>GRID / :EMPTY</small><h2>빈 셀 두 곳</h2><section><div>A</div><div></div><div>B</div><div>C</div><div>D</div><div></div><div>E</div><div>F</div></section><button>빈 칸 숨기기</button></main>',
    css:
      base +
      'body{background:#f8f2e6}section{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}div{display:grid;place-items:center;height:clamp(52px,13vh,100px);background:#076d70;color:white;border-radius:12px;font:bold 24px monospace}div:nth-child(3n+1){background:#255072}div:empty{background:repeating-linear-gradient(135deg,#ffddcf 0 6px,transparent 6px 16px);outline:2px dashed #b2371e;outline-offset:-3px}section.packed div:empty{display:none}',
    js: `const button=document.querySelector('button')
button.onclick=()=>{
 const packed=document.querySelector('section').classList.toggle('packed')
 document.querySelector('h2').textContent=packed?'여섯 칸으로 정리':'빈 셀 두 곳'
 button.textContent=packed?'빈 칸 표시':'빈 칸 숨기기'
}`,
    expected: { selector: 'section.packed div:last-child' },
  },
  {
    slug: 'pen-01mav566kmepvnbtq55ejppaz7',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/JjxajdE',
    title: '한 줄 말줄임표와 전체 제목 줄바꿈 비교',
    section: 'text',
    reason:
      'CSS In Real Life의 텍스트 넘침 해설을 따라 공간이 부족한 한 줄 제목에 말줄임표를 적용하고, 눌러서 잘린 문장을 전부 볼 수 있도록 했다.',
    html: '<main><small>READING LIST</small><article><time>봄호 · 에세이 04</time><h2 id="title">오래된 역에서 출발한 작은 기차가 바다를 건너 숲 끝의 마을에 도착하기까지</h2><p>여행 편집부</p></article><button aria-expanded="false" aria-controls="title">제목 전체 보기</button></main>',
    css:
      base +
      'body{background:#302338;color:white}main{width:min(86vw,420px)}article{background:#fff0dc;color:#392337;border-radius:14px;padding:24px;margin-top:16px;border-top:9px solid #f88e70}time{font-size:14px}h2{font-size:clamp(20px,4vw,26px);line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}h2.expanded{white-space:normal;word-break:keep-all}p{margin-bottom:0}button{background:#ffb796;color:#302338}',
    js: `const button=document.querySelector('button')
button.onclick=()=>{
 const expanded=document.querySelector('h2').classList.toggle('expanded')
 button.setAttribute('aria-expanded',expanded)
 button.textContent=expanded?'한 줄로 줄이기':'제목 전체 보기'
}`,
    expected: { selector: 'h2.expanded' },
  },
]
