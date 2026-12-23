export const examples = [
  {
    slug: 'pen-01magvwejn74532wnqqbr9sve7',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/QWVWdjz',
    title: '기온 편차의 부호를 뒤집는 발산 색상 지도',
    section: 'dashboard',
    reason:
      '양 끝값과 0을 지정하는 발산 척도에서 정의역을 뒤집으면 중립색은 고정되고 음수와 양수의 색만 서로 바뀐다.',
    html: '<main><header>Δ TEMP\u3000 /\u3000 24 HOURS</header><h1>시간별 기온 편차</h1><section></section><footer><span>−8°C</span><span>0</span><span>+8°C</span></footer><button aria-pressed="false">색상 방향 반전</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;background:#112439;color:#fff;font:14px system-ui}main{width:min(88vw,520px);padding:18px 0}header{letter-spacing:3px;color:#aed3ed;font-size:11px}h1{font-size:clamp(20px,5vw,34px);margin:9px 0 22px}section{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}strong{display:grid;place-items:center;height:clamp(34px,11vh,66px);border-radius:7px;color:#112439;transition:background-color .34s}footer{display:flex;justify-content:space-between;padding-top:10px;background:linear-gradient(90deg,#70baff,#fff4b5,#ff7969) top/100% 4px no-repeat;margin:15px 0;font-size:12px}main:has([aria-pressed=true]) footer{background-image:linear-gradient(270deg,#70baff,#fff4b5,#ff7969)}button{border:none;border-radius:22px;padding:12px 20px;color:#112439;background:#fff;font-weight:bold;cursor:pointer}',
    js: `const values=[-5,-7,-8,-8,-7,-6,-3,0,2,3,5,6,8,7,7,5,3,1,0,-2,-3,-4,-4,-5]
const cells=values.map(v=>{
 const el=document.createElement('strong')
 el.textContent=(v>0?'+':'')+v
 document.querySelector('section').append(el)
 return el
})
const reverse=document.querySelector('button')
function mapValues(direction){
 cells.forEach((el,i)=>{
   const value=values[i]*direction
   const end=value<0?'#70baff':'#ff7969'
   el.style.backgroundColor='color-mix(in srgb,'+end+' '+Math.abs(value)*12.5+'%,#fff4b5)'
 })
}
mapValues(1)
reverse.onclick=()=>{
 const flipped=reverse.getAttribute('aria-pressed')==='false'
 reverse.setAttribute('aria-pressed', String(flipped))
 mapValues(flipped?-1:1)
}`,
    expected: { selector: 'main:has(button[aria-pressed=true]) section strong:nth-child(8)' },
  },
  {
    slug: 'pen-01magvwf4ek0n7e0gcqgwjbew1',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/NWVqjwm',
    title: '앵커 격자에서 팝오버의 기준 영역 전환',
    section: 'modal',
    reason:
      'CSS position-area로 버튼 아래의 배치 영역을 정하고 수평으로 반 칸 이동한 뒤 위쪽 영역과 비교한다.',
    html: '<main><small>POSITION AREA</small><div class="grid"><button popovertarget="hint">위치 전환 ↕</button><div id="hint" popover="manual">bottom\u3000↘</div></div></main>',
    css: '*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;background:#ede8fd;color:#261753;font:600 14px system-ui}main{text-align:center}small{letter-spacing:4px} .grid{width:min(90vw,500px);height:clamp(210px,65vh,360px);margin-top:18px;background:linear-gradient(90deg,transparent calc(50% - 60px),#d9cdfa 0 calc(50% + 60px),transparent 0),linear-gradient(transparent calc(50% - 24px),#d9cdfa 0 calc(50% + 24px),transparent 0),#f8f6ff;border-radius:19px;display:grid;place-items:center}button{width:120px;height:48px;anchor-name:--pin;border:none;background:#4f31aa;color:white;border-radius:10px;cursor:pointer;font-weight:bold}#hint{position:fixed;position-anchor:--pin;inset:auto;position-area:bottom;justify-self:center;align-self:start;margin:10px 0;width:110px;padding:14px 0;border:none;border-radius:9px;background:#261753;color:white;transform:translateX(50%)}#hint.above{position-area:top;align-self:end;transform:translateX(-50%);background:#c4f777;color:#261753;animation:land .3s ease-out}@keyframes land{from{opacity:0;translate:0 -14px}}',
    js: `const hint=document.querySelector('#hint')
hint.showPopover()
document.querySelector('button').onclick=event=>{
 event.preventDefault()
 const above=hint.classList.toggle('above')
 hint.textContent=above?'top\u3000↖':'bottom\u3000↘'
}`,
    expected: { selector: '#hint.above:popover-open' },
  },
  {
    slug: 'pen-01magvwfvx2610cem4sch7j1e9',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/XWPNqyP',
    title: '사이드 패널이 열리며 재배치되는 여행 카드',
    section: 'navigation',
    reason:
      '왼쪽 조작으로 접힌 패널의 그리드 열을 펼친다. 오른쪽 카드는 남은 폭에 따라 컨테이너 쿼리로 구성을 바꾼다.',
    html: '<main><nav><button aria-expanded="false" aria-controls="route">☰<br>경로</button></nav><aside id="route" inert><div><b>걷는 길</b><ol><li>숲 입구</li><li>구름길</li><li>전망대</li></ol></div></aside><section><article><div></div><header><small>TRAIL\u300004</small><h1>솔바람길</h1><span>4.2 km</span></header></article></section></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#e6eddf;font:14px system-ui;color:#1a4136}main{display:grid;width:min(95vw,740px);grid-template-columns:56px 0fr 4fr;transition:grid-template-columns .36s;border-radius:18px;overflow:hidden;background:white}main:has([aria-expanded=true]){grid-template-columns:56px 2fr 4fr}nav,aside{background:#17483c;color:#edf3ce}button{margin:15px 6px;border:0;background:#def59c;color:#17483c;border-radius:12px;width:44px;height:58px;font-weight:bold;cursor:pointer}aside{min-width:0;overflow:hidden}aside div{white-space:nowrap;padding:24px 4px}ol{padding-left:21px;line-height:3}section{min-width:0;container-type:inline-size}article{display:grid;gap:16px;padding:16px;align-items:center}article div{min-height:160px;border-radius:12px;background:radial-gradient(circle at 62% 25%,#fff7c7 9%,transparent 9.5%),linear-gradient(150deg,transparent 57%,#245949 57.5%),linear-gradient(32deg,#83a775 46%,#efbc83 46.5%)}h1{margin:7px 0;font-size:clamp(17px,7cqw,30px)}small{letter-spacing:2px}@container(min-width:520px){article{grid-template-columns:1.2fr 1fr;padding:24px}article div{min-height:245px}}',
    js: `const control=document.querySelector('button')
control.onclick=()=>{
 const open=control.getAttribute('aria-expanded')==='false'
 control.setAttribute('aria-expanded',String(open))
 document.querySelector('aside').inert=!open
}`,
    expected: { selector: 'main:has(button[aria-expanded=true]) aside:not([inert])' },
  },
  {
    slug: 'pen-01magvwh516y4sp6c5q8ebn9da',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/GRyQZWZ',
    title: '현재 메뉴만 강조하고 이웃 항목 흐리기',
    section: 'navigation',
    reason:
      '부모의 :has()로 링크의 호버를 감지해 현재 항목에 테두리를 표시하고 다른 링크의 불투명도를 낮춘다. 터치에서도 선택을 유지한다.',
    html: '<main><small>STUDIO\u3000 /\u3000 INDEX</small><nav><button>작업</button><button>기록</button><button>소개</button><button>연락</button></nav><output>메뉴 위로 마우스를 옮겨 보세요</output></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#2b1b32;display:grid;place-items:center;color:#ffe6cc;font:14px system-ui}main{width:min(90vw,680px)}small{letter-spacing:4px;color:#ffc288}nav{display:flex;gap:4px;margin:24px 0;border-block:1px solid #976577;padding:18px 0}button{flex:1;border:2px solid transparent;border-radius:100px;cursor:pointer;font:700 clamp(16px,4vw,30px) system-ui;padding:16px 0;background:transparent;color:inherit;transition:opacity .25s,border-color .25s,background-color .25s}nav:has(button:hover) button:not(:hover),nav:not(:has(button:hover)):has([aria-current]) button:not([aria-current]){opacity:.42}button:hover,nav:not(:has(button:hover)) [aria-current]{border-color:#ffd499;background:#65364e}output{color:#ffc288}',
    js: `const links=document.querySelectorAll('button')
links.forEach((link,index)=>link.onclick=()=>{
 links.forEach(other=>other.removeAttribute('aria-current'))
 link.setAttribute('aria-current','page')
 document.querySelector('output').textContent='0'+(index+1)+'\u3000/\u3000'+link.textContent
})`,
    expected: { selector: 'nav button:first-child[aria-current=page]' },
  },
]
