export const examples = [
  {
    slug: 'pen-01magvwgdrrk92kfjf0j88x04f',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/dymZMgo',
    title: '음수 지연으로 시작부터 물결치는 글자',
    section: 'text',
    reason:
      '글자마다 음수 지연을 주어 첫 프레임부터 다른 높이에서 뛰게 한다. 지연을 없애면 여섯 글자가 동시에 뛴다.',
    html: '<main><header>TYPE / 06</header><h1 aria-label="SPRING"><span>S</span><span>P</span><span>R</span><span>I</span><span>N</span><span>G</span></h1><output>글자 간격 −0.15초</output><button>동시에 뛰기</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#203629;color:#dcfa89;font:16px system-ui}main{width:min(84vw,740px);text-align:center}header{letter-spacing:.25em;text-align:left;font-size:13px}h1{display:flex;justify-content:space-between;font:900 min(19vw,162px)/1 Arial,sans-serif;border-bottom:2px solid;margin: min(14vw,90px) 0 28px}span{animation:jump .9s ease-in-out infinite;animation-delay:calc(var(--n) * -.15s)}span:nth-child(even){color:#ffad82}.sync span{animation-delay:0s}@keyframes jump{0%,100%{transform:translateY(0) scaleY(.88)}50%{transform:translateY(-42%) scaleY(1.1)}}output{display:block;font-variant-numeric:tabular-nums}button{margin-top:18px;border:0;border-radius:99px;padding:13px 26px;background:#dcfa89;color:#203629;font:600 15px system-ui;cursor:pointer}.sync button{background:#ffad82}',
    js: "const stage=document.querySelector('main'),button=document.querySelector('button')\ndocument.querySelectorAll('span').forEach((el,n)=>el.style.setProperty('--n',n))\nbutton.onclick=()=>{const sync=stage.classList.toggle('sync');document.querySelector('output').textContent=sync?'글자 간격 0초':'글자 간격 −0.15초';button.textContent=sync?'물결로 뛰기':'동시에 뛰기'}",
    expected: { selector: 'main.sync span:nth-child(3)' },
  },
  {
    slug: 'pen-01magvwhpyp5z1n90315bk54ng',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/JjyNXQZ',
    title: '기기의 동작 줄이기 설정을 따르는 궤도 스위치',
    section: 'button',
    reason:
      'prefers-reduced-motion에 맞춰 처음 재생 상태를 정하고 버튼으로 궤도 회전을 멈추거나 직전 위치부터 다시 재생한다.',
    html: '<main><div class="sky" aria-hidden="true"><div class="orbit"></div></div><div class="controls"><h1>궤도 애니메이션</h1><button><span></span></button></div></main>',
    css: '*{box-sizing:border-box}body{margin:0;background:#efece7;color:#132237;font:16px system-ui;min-height:100vh;display:grid;place-items:center}main{border-radius:28px;overflow:hidden;width:min(88vw,520px);background:white}.sky{background:radial-gradient(circle,#ffdf84 0 11%,#493d64 11.5%,#151b33 50%);padding:8%;display:grid;place-items:center}.orbit{width:65%;aspect-ratio:1;border:1px solid #accdfa88;border-radius:50%;position:relative;animation:rotate 5s linear infinite}.orbit:before,.orbit:after{content:"";position:absolute;border-radius:50%;transform:translate(-50%,-50%);aspect-ratio:1}.orbit:before{left:50%;top:0;width:16%;background:#83e6de;box-shadow:0 0 24px #83e6de60}.orbit:after{left:50%;top:100%;width:8%;background:#fb9393}@keyframes rotate{from{transform:rotate(40deg)}to{transform:rotate(400deg)}}.paused .orbit{animation-play-state:paused}.controls{padding:22px;display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center}h1{margin:0;font-size:18px}button{color:white;background:#245c5c;border:none;font:600 15px system-ui;cursor:pointer;border-radius:14px;padding:13px 21px}.paused button{background:#523975}',
    js: "const motion=matchMedia('(prefers-reduced-motion: reduce)'),button=document.querySelector('button'),main=document.querySelector('main')\nfunction pause(value){main.classList.toggle('paused',value);button.querySelector('span').textContent=value?'움직임 켜기':'움직임 끄기'}\npause(motion.matches)\nmotion.onchange=e=>pause(e.matches)\nbutton.onclick=()=>{pause(!main.classList.contains('paused'));main.dataset.control=main.classList.contains('paused')?'paused':'playing'}",
    expected: { selector: 'main[data-control] .orbit' },
  },
  {
    slug: 'pen-01magvwk5fxk7bxtsfemh2c7ac',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/xxdMKRK',
    title: '원형 마스크가 퍼지며 낮과 밤이 바뀌는 풍경',
    section: 'image',
    reason:
      '애니메이션으로 움직이는 마스크를 장면 전환에 쓴다. 원의 반지름만 바꾸어 뒤쪽 풍경을 가리거나 드러낸다.',
    html: '<main><article><section>DAY</section><section class="night">NIGHT</section></article><button>밤으로 전환</button></main>',
    css: '*{box-sizing:border-box}body{margin:0;background:#e0e4da;display:grid;place-items:center;min-height:100vh}main{text-align:center;width:min(88vw,720px)}article{position:relative;border-radius:22px;overflow:hidden;aspect-ratio:1.55}section{position:absolute;inset:0;text-align:left;padding:6%;font:800 min(9vw,70px)/1 Arial,sans-serif;color:#87332a;background:radial-gradient(circle at 73% 30%,#fffac6 0 10%,transparent 10.3%),linear-gradient(#fdb066,#fbe1ae);--hill:#db7950;--ridge:#7f3930}section:before,section:after{content:"";position:absolute;inset:0;background:var(--hill);clip-path:polygon(0 100%,0 45%,28% 65%,49% 41%,71% 67%,100% 47%,100% 100%)}section:after{background:var(--ridge);clip-path:polygon(0 100%,0 72%,32% 53%,71% 83%,100% 61%,100% 100%)}.night{background:radial-gradient(circle at 73% 30%,#e5fdff 0 8%,transparent 8.3%),linear-gradient(#131b48,#b6a1ef);--hill:#4e548a;--ridge:#202753;color:#ecedfa;clip-path:circle(0% at 73% 30%);transition:clip-path 1.1s cubic-bezier(.4,0,.2,1)}.dark .night{clip-path:circle(115% at 73% 30%)}button{margin-top:20px;padding:14px 28px;border:0;background:#87332a;border-radius:99px;font:600 16px system-ui;color:white;cursor:pointer}.dark button{background:#202753}',
    js: "const button=document.querySelector('button')\nbutton.onclick=()=>{const dark=document.querySelector('main').classList.toggle('dark');button.textContent=dark?'낮으로 전환':'밤으로 전환'}",
    expected: { selector: 'main.dark .night' },
  },
]
