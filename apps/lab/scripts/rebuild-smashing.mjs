export const examples = [
  {
    slug: 'pen-01mae5m57e6a8k8va9kzzanz12',
    canonicalUrl: 'https://codepen.io/editor/smashingmag/pen/01a15e94-79c6-70b1-97d4-66b7c2d736b0',
    title: '스크롤에 맞춰 부채처럼 펼쳐지는 숫자 카드',
    section: 'card',
    reason:
      'Smashing Magazine의 CSS random() 글 중 부채꼴 카드 데모를 참고해 스크롤 진행도와 카드별 회전 오차를 결합했다.',
    html: '<main><small>DECK STUDY / 01</small><div></div><button>카드 펼치기</button><p>아래로 스크롤해도 펼쳐져요</p></main>',
    css: `*{box-sizing:border-box}body{margin:0;height:200vh;background:#122d2d;color:#f9f4db;font:15px system-ui}main{position:sticky;top:0;height:100vh;overflow:hidden;display:grid;place-items:center;align-content:center}small{letter-spacing:.25em}div{width:25vmin;height:38vmin;position:relative;margin:8vmin 0 14vmin}i{position:absolute;inset:0;border-radius:2vmin;background:var(--c);color:#192323;box-shadow:0 2px 10px #0019;transform-origin:50% 135%;font:bold 6vmin Georgia;padding:2vmin;border:.6vmin solid ivory}i:after{content:'✳';display:block;font:14vmin system-ui;text-align:center}button{background:#edf4ad;border:0;padding:13px 26px;border-radius:50px;color:#122d2d;font-weight:bold;cursor:pointer}p{font-size:12px;color:#9abcb5}`,
    js: `const toggle=document.querySelector('button'),cards=['#ff8a68','#93acfa','#ffdd6b','#89dcca','#e9aee0'].map((c,i)=>{const el=document.createElement('i');el.style.setProperty('--c',c);el.textContent='0'+(i+1);document.querySelector('div').append(el);return {el,tilt:Math.random()*6-3}})
function update(){const progress=Math.min(1,scrollY/innerHeight);cards.forEach(({el,tilt},i)=>el.style.transform='rotate('+((i-2)*(2+16*progress)+tilt)+'deg)');toggle.setAttribute('aria-expanded',String(progress>.5));toggle.textContent=progress>.5?'카드 모으기':'카드 펼치기'}
toggle.onclick=()=>scrollTo(0,scrollY>innerHeight/2?0:innerHeight);onscroll=onresize=update;update()`,
    expected: { selector: 'button[aria-expanded="true"]' },
  },
  {
    slug: 'pen-01mae5m602weef4r46f5n6exzb',
    canonicalUrl: 'https://codepen.io/smashingmag/pen/01a016dc-399c-7652-b172-4cd4663746b9',
    title: 'SVG 색상과 투명도 변화를 겹쳐 보는 타이밍 차트',
    section: 'graphics',
    reason: 'SMIL 타이밍 차트 글에서 색상과 불투명도의 시작 시간을 분리하는 기법을 참고했다.',
    html: `<main><header>SMIL / 02</header><svg viewBox="0 0 320 240"><defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2" fill="#94a2cb"/></pattern></defs><rect width="320" height="150" fill="url(#dots)"/><circle r="63" cx="160" cy="75" fill="#5461f8"><animate id="color" attributeName="fill" values="#5461f8;#f54e81;#ffc963" dur="1.2s" begin="indefinite" fill="freeze"/><animate attributeName="opacity" values="1;.17;1" dur="1.4s" begin="color.begin+0.3s" fill="freeze"/></circle><text x="4" y="187">색상</text><text x="4" y="219">투명도</text><rect x="66" y="175" width="170" height="12" rx="6" fill="#f54e81"/><rect x="108" y="207" width="198" height="12" rx="6" fill="#5461f8"/><path d="M66 165v64" stroke="#151837" stroke-width="3"><animateTransform attributeName="transform" type="translate" from="0 0" to="240 0" begin="color.begin" dur="1.7s" fill="freeze"/></path></svg><button>타이밍 재생</button></main>`,
    css: `body{margin:0;min-height:100vh;display:grid;place-items:center;background:#dee4f6;font:14px system-ui}main{width:min(80vw,65vh,460px);padding:4vmin;text-align:center;background:#fff;border-radius:24px;color:#151837}header{letter-spacing:.25em}svg{display:block;margin:3vmin 0}button{background:#151837;color:white;font-weight:bold;border:none;border-radius:10px;padding:12px 26px;cursor:pointer}`,
    js: `const play=document.querySelector('button'),color=document.getElementById('color');play.onclick=()=>{color.beginElement();play.dataset.phase='playing';play.textContent='처음부터 재생'};color.addEventListener('endEvent',()=>play.dataset.phase='complete')`,
    expected: { selector: 'button[data-phase="playing"]' },
  },
  {
    slug: 'pen-01mae5m6cjmc4qe92ev5ntm7fb',
    canonicalUrl: 'https://codepen.io/smashingmag/pen/XJMxVgP',
    title: '목록 선택을 반영하는 CSS :has()와 클래스 전환 비교',
    section: 'dashboard',
    reason:
      '현대 CSS 복잡도 글의 네 번째 시나리오를 축소했다. 선택 시 도구 막대 스타일 갱신을 두 방식으로 측정하고 실제 이번 실행값만 표시한다.',
    html: '<main><header>STYLE TEST</header><select aria-label="스타일 방식"><option value="rule">CSS :has()</option><option value="class">JS 클래스</option></select><section><strong>선택 없음</strong><div></div></section><output>항목을 눌러 갱신 시간 측정</output></main>',
    css: `*{box-sizing:border-box}body{display:grid;place-items:center;margin:0;min-height:100vh;background:#1b1d21;color:#eee;font:15px system-ui}main{width:min(88vw,470px)}header{font:700 22px monospace;letter-spacing:.2em;display:inline-block}select{float:right;background:#343842;color:white;padding:5px}section{margin:22px 0 14px;background:#292c33;border-radius:18px;overflow:hidden}strong,button{display:block;width:100%;padding:14px 20px;text-align:left;background:transparent;color:inherit;border:0;font:inherit}strong{background:#434957}section.rule:has(>div>.selected) strong,strong.active{background:#aff574;color:#192519}div{height:min(48vh,286px);overflow:auto}button{cursor:pointer;border-bottom:1px solid #454955}button:after{content:'○';float:right}.selected{background:#205041;color:#c5fb9e}.selected:after{content:'✓'}output{color:#b7bac1}`,
    js: `const list=document.querySelector('div'),bar=document.querySelector('strong'),mode=document.querySelector('select'),area=document.querySelector('section');let chosen
for(let i=1;i<=300;i++){const row=document.createElement('button');row.textContent='레이어 '+String(i).padStart(3,'0');list.append(row)}
function sync(){area.className=mode.value;bar.classList.toggle('active',!!chosen&&mode.value==='class');bar.textContent=chosen?chosen.textContent+' 선택':'선택 없음'}
list.onclick=e=>{const row=e.target.closest('button');if(!row)return;const start=performance.now();chosen?.classList.remove('selected');chosen=chosen===row?null:row;chosen?.classList.add('selected');sync();void bar.offsetHeight;document.querySelector('output').textContent='이번 변경 · '+(performance.now()-start).toFixed(2)+' ms'}
mode.onchange=sync;sync()`,
    expected: { selector: 'button.selected' },
  },
  {
    slug: 'pen-01mae5m6xxnkca3swzcxr7ej3c',
    canonicalUrl: 'https://codepen.io/meodai/pen/pXNpXe',
    title: '이름 검색과 가까운 색을 함께 보여주는 컬러 피커',
    section: 'form',
    reason:
      '이름 짓기 글에 소개된 색 선택과 색명 검색을 소규모 한글 팔레트와 RGB 거리 계산으로 재구성했다.',
    html: '<main><section><input type="color" aria-label="색 선택" value="#145e60"><strong>청록</strong><output>#145E60</output></section><input type="search" placeholder="색 이름 또는 HEX 검색" aria-label="색 검색"><div></div></main>',
    css: `*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;background:#e9e5db;color:#272523;font:15px system-ui}main{width:min(88vw,440px);background:white;border-radius:22px;padding:14px}section{padding:24px;background:#145e60;border-radius:14px;color:white;transition:background .32s}strong,output{display:block}strong{font-size:1.6rem}output{font:18px monospace;margin-top:8px}input[type=color]{float:right;width:54px;height:54px;border:0;cursor:pointer}input[type=search]{margin:14px 0;padding:12px;width:100%;border-radius:9px;border:1px solid #ddd}div{display:grid;grid-template-columns:1fr 1fr;gap:8px}button{text-align:left;border:1px solid transparent;padding:10px;background:#f7f6f3;border-radius:10px;cursor:pointer}button:before{content:'';display:inline-block;width:24px;height:24px;vertical-align:middle;background:var(--tone);border-radius:50%;margin-right:9px}button[aria-pressed=true]{border-color:#333}`,
    js: `const tones={'산호':'#b64345','청록':'#145e60','포도':'#68468f','남색':'#253472','황토':'#976629','자두':'#872550'},picker=document.querySelector('input'),search=document.querySelector('[type=search]'),grid=document.querySelector('div')
function rgb(hex){return hex.slice(1).match(/../g).map(v=>parseInt(v,16))}
function show(){const v=picker.value,a=rgb(v),distance=h=>rgb(h).reduce((s,x,i)=>s+(x-a[i])**2,0),near=Object.keys(tones).sort((x,y)=>distance(tones[x])-distance(tones[y]))[0],stage=document.querySelector('section')
stage.style.background=v;stage.style.color=a[0]*.299+a[1]*.587+a[2]*.114>145?'black':'white';stage.querySelector('strong').textContent=(tones[near]===v?'':'가까운 색 · ')+near;stage.querySelector('output').textContent=v.toUpperCase()
grid.replaceChildren();for(const [name,value] of Object.entries(tones)){if(!(name+value).includes(search.value.trim().toLowerCase()))continue;const b=document.createElement('button');b.textContent=name;b.style.setProperty('--tone',value);b.dataset.name=name;b.setAttribute('aria-pressed',String(value===v));b.onclick=()=>{picker.value=value;show()};grid.append(b)}if(!grid.children.length)grid.textContent='일치하는 색이 없어요'}
picker.oninput=search.oninput=show;show()`,
    expected: { selector: 'button[data-name="산호"][aria-pressed="true"]' },
  },
  {
    slug: 'pen-01mae5m7ajtnac383q5z29sg0k',
    canonicalUrl: 'https://codepen.io/ia-dev/pen/PwborQB',
    title: '클릭한 방향으로 눌렸다 튀어 오르는 젤리 캐릭터',
    section: 'button',
    reason:
      '촉각 UX 글에서 소개한 클릭 시 캐릭터의 구간별 반응을 자체 도형과 Web Animations의 압축·반동·복귀 단계로 표현했다.',
    html: '<main><small>BOUNCE LAB</small><button aria-label="젤리 누르기"><i></i><i></i><b></b></button><output>젤리를 눌러 보세요</output></main>',
    css: `body{margin:0;display:grid;min-height:100vh;place-items:center;background:#ffd580;font:16px system-ui;color:#542339}main{text-align:center}small{letter-spacing:.32em;font-weight:bold}button{display:block;position:relative;background:#f25564;border:5px solid #542339;border-radius:52% 52% 32% 32%;width:52vmin;height:45vmin;margin:12vmin auto 8vmin;transform-origin:bottom;box-shadow:inset 2vmin 3vmin #ff8b88,inset 0 -4vmin #d83657,0 3vmin #cc874b;cursor:pointer}i,b{position:absolute;background:#542339}i{top:36%;left:25%;width:11%;height:18%;border-radius:50%}i+i{left:64%}b{top:57%;left:40%;width:20%;height:10%;border-radius:0 0 100px 100px}button[data-phase=jump] b{height:19%;border-radius:50%}button[data-phase=jump] i{height:5%}output{font-weight:700}`,
    js: `const jelly=document.querySelector('button');let count=0,animation
jelly.onclick=e=>{animation?.cancel();const angle=e.offsetX<jelly.clientWidth/2?12:-12;jelly.dataset.phase='jump';document.querySelector('output').textContent=++count+'번 통통!'
animation=jelly.animate([{transform:'none'},{transform:'scale(1.23,.56)',offset:.18},{transform:'translateY(-10vmin) rotate('+angle+'deg) scale(.84,1.15)',offset:.52},{transform:'scale(1.15,.8)',offset:.79},{transform:'none'}],{duration:910,easing:'ease-in-out'});animation.onfinish=()=>jelly.dataset.phase='idle'}`,
    expected: { selector: 'button[data-phase="jump"]' },
  },
  {
    slug: 'pen-01mae5m7pr1f7scczv6d45x0eh',
    canonicalUrl: 'https://codepen.io/editor/smashingmag/pen/01a15e93-849d-72a9-9254-3f4305e58a34',
    title: '각도에 따라 그림자가 달라지는 여행 사진 보드',
    section: 'gallery',
    reason:
      'CSS 무작위 기울기 글의 휴가 사진 예시를 바탕으로 위치·그림자 방향을 난수에 연동하고 사진 선택 시 정렬과 확대를 유지한다.',
    html: '<main><h1>Postcards</h1><div></div><p>사진을 선택하면 반듯하게 펼쳐져요</p></main>',
    css: `body{background:radial-gradient(#c7c0aa .9px,transparent 1px) 0 0/14px 14px,#eae2cc;display:grid;min-height:100vh;place-items:center;margin:0;color:#453b32}main{width:min(78vw,57vh,480px);text-align:center}h1{font:italic bold 6vmin Georgia;margin:0 0 5vmin}div{display:grid;grid-template-columns:1fr 1fr;gap:4vmin}button{background:#fffdf6;border:0;padding:1.5vmin;font:italic 3vmin Georgia;color:inherit;cursor:pointer;transform:translateY(var(--y)) rotate(var(--r));box-shadow:var(--x) 8px 13px #49361342;transition:transform .32s,box-shadow .32s}button:before{content:'';display:block;aspect-ratio:1.22;background:radial-gradient(circle at 67% 30%,#ffefb8 9%,transparent 10%),linear-gradient(150deg,transparent 54%,var(--land) 55%),linear-gradient(29deg,var(--hill) 46%,transparent 47%),var(--sky);margin-bottom:1vmin}button[aria-pressed=true]{transform:rotate(0) scale(1.22);box-shadow:0 16px 25px #33210d50;z-index:1}p{font:14px system-ui;margin:6vmin 0 0}`,
    js: `const board=document.querySelector('div')
for(const [title,sky,hill,land] of [['Alps','#92c3e5','#647f87','#31525a'],['Dunes','#ffe199','#b45635','#de8c43'],['Isles','#ffafaa','#148288','#0a5964'],['Fjord','#b79bda','#524878','#383651']]){
 const photo=document.createElement('button'),angle=(Math.random()*4+3)*(Math.random()>.5?1:-1);photo.textContent=title;photo.setAttribute('aria-pressed','false')
 for(const [key,value] of Object.entries({sky,hill,land,x:angle+'px',r:angle+'deg',y:(Math.random()*12-6)+'px'}))photo.style.setProperty('--'+key,value)
 photo.onclick=()=>{const selected=photo.getAttribute('aria-pressed')==='true';for(const other of board.children)other.setAttribute('aria-pressed','false');photo.setAttribute('aria-pressed',String(!selected))}
 board.append(photo)
}`,
    expected: { selector: 'button[aria-pressed="true"]' },
  },
]
