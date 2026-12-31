const base = `
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#122438;color:#f5f4ef;font:16px system-ui,sans-serif}
main{width:min(88vw,480px);text-align:center;display:grid;justify-items:center;gap:22px}
button{border:1px solid;border-radius:26px;padding:11px 21px;background:none;color:inherit;font:inherit;cursor:pointer}
button:focus-visible{outline:3px solid #f3b459;outline-offset:4px}
`
function make(slug, pen, title, section, reason, html, css, start, end, selector, extra = '') {
  return {
    slug,
    canonicalUrl: 'https://codepen.io/' + pen,
    title,
    section,
    reason: 'CSS In Real Life에서 소개한 ' + reason,
    html: '<main>' + html + '<button aria-pressed="false">' + start + '</button></main>',
    css: base + css,
    js: `const panel=document.querySelector('main'),btn=document.querySelector('button')
btn.onclick=()=>{
 const on=panel.classList.toggle('active')
 btn.textContent=on?'${end}':'${start}'
 btn.setAttribute('aria-pressed',String(on))
 ${extra}
}`,
    expected: { selector: 'main.active ' + selector },
  }
}
export const examples = [
  make(
    'pen-01mb5hjdr3e8vmzvp13srw7sar',
    'thebabydino/pen/LYGGwrm',
    '불투명한 풍경 그림의 명암을 망점으로 인쇄하기',
    'image',
    'Ana의 불투명 이미지 하프톤 처리를 직접 그린 SVG에 그레이스케일과 망점 합성으로 구현했다.',
    '<div><svg viewBox="0 0 400 260"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#a64982"/><stop offset="1" stop-color="#ffdf99"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h400v260H0z"/><circle cx="253" cy="97" r="61" fill="#fff9ce"/><path fill="#765579" d="M0 118L72 64 203 197 344 93 400 126V260H0Z"/><path fill="#372b4d" d="M0 231L137 113 260 210 400 142V260H0Z"/></svg></div>',
    `div{width:min(100%,60vh);position:relative;border-radius:12px;overflow:hidden;isolation:isolate}svg{display:block;width:100%}.active div{filter:grayscale(1) contrast(15)}.active div::after{content:"";position:absolute;inset:0;background:radial-gradient(circle,#000,#fff 72%) 0 0/8px 8px;mix-blend-mode:hard-light}`,
    '망점 인쇄하기',
    '원래 색 보기',
    'div svg',
  ),
  make(
    'pen-01mb5hjef447n4eycf8vzj31b3',
    'michellebarker/pen/eYegQRG',
    '긴 문장에 맞춰 늘어나는 2대 1 카드',
    'card',
    '고정 너비에 선호 비율을 준 세 상자 중 텍스트가 긴 상자만 늘어나는 예제를 재구성했다.',
    '<section><div>오전</div><div>오후</div><div>저녁<span hidden>에는 해안 산책로를 걸으며 등대에 불이 켜지는 모습을 감상합니다.</span></div></section>',
    `section{display:grid;width:100%;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:8px}div{aspect-ratio:2/1;width:100%;background:#a1dbff;color:#132639;border-radius:10px;padding:10px;font-size:clamp(14px,3vw,17px);line-height:1.45}div:last-child{background:#c1aff8;min-height:min-content}`,
    '저녁 일정 펼치기',
    '일정 접기',
    'div span:not([hidden])',
    "panel.querySelector('span').hidden=!on",
  ),
  make(
    'pen-01mb5hjf0ntpwe7wz03hkm7tck',
    'lynnandtonic/pen/PoZpjOr',
    '겹친 그라디언트로 만드는 포스터 접힘 자국',
    'graphics',
    'Lynn의 겹친 배경 그라디언트 기법으로 새 포스터의 앞뒤 접힘 명암을 비교한다.',
    '<article>FOLD<br>STUDY<small>02 / PAPER</small></article>',
    `body{background:#d8e1dc;color:#183137}article{width:min(64vw,42vh,260px);aspect-ratio:3/4;position:relative;text-align:left;padding:6%;font:bold min(10vw,7vh,48px)/.95 system-ui;letter-spacing:-.06em;box-shadow:4px 11px 20px #13283238;background:radial-gradient(circle at 70% 70%,#fa633b 0 30%,transparent 30.4%),#ffe997}small{display:block;font:600 12px monospace;letter-spacing:1px;margin-top:10%}article::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,#fff7 49.8%,#40190044 50%,transparent),linear-gradient(transparent,#36180055 33.2%,#fff6 33.4%,transparent 50%,#fff8 66.5%,#2b110055 66.7%,transparent);transition:opacity .3s}.active article::after{opacity:0}`,
    '접힌 자국 펴기',
    '접힌 자국 보기',
    'article',
  ),
  make(
    'pen-01mb5hjfqq2gv82efbk72hje6t',
    'michellebarker/pen/JjbEjrX',
    '몸마디를 따라 굽이치는 입체 애벌레',
    'graphics',
    'Three JS grub의 애벌레 애니메이션을 CSS 구체와 마디별 지연으로 재구성했다. 이동과 정지를 전환한다.',
    '<section>' +
      Array.from({ length: 8 }, (_, i) => '<i style="--n:' + i + '"></i>').join('') +
      '</section>',
    `body{background:#173930}section{width:100%;display:flex;align-items:end;justify-content:center;height:150px;border-bottom:3px solid #638967;background:radial-gradient(ellipse 42% 5% at center bottom,#051d15,transparent)}i{display:block;width:12%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 33% 26%,#effc96,#9dd331 44%,#34651d 85%);animation:crawl 1.5s calc(-.15s * var(--n)) infinite ease-in-out}i:last-child{width:15%;position:relative;background:radial-gradient(circle at 68% 36%,#182f29 6%,white 6.5% 12%,transparent 13%),radial-gradient(circle at 30% 26%,#ffdf8e,#e37c31 60%,#83381e)}.active i{animation:none}@keyframes crawl{0%,100%{transform:translateY(0)}50%{transform:translateY(-110%)}}`,
    '몸 펴고 멈추기',
    '다시 움직이기',
    'section i:last-child',
  ),
  make(
    'pen-01mb5hjgej6fpg5cs8y4rb0ana',
    'michellebarker/pen/NWRrgxX',
    '자동 배치된 세 레이어를 한 그리드 칸에 겹치기',
    'card',
    'Grid 오버레이에서 자동 배치를 공통 grid-area로 바꾸어 배경, 반투명 필터, 문구를 포개는 원리를 보여준다.',
    '<article><div></div><i></i><strong>BLUE HOUR</strong></article>',
    `article{width:100%;height:min(48vh,255px);display:grid;grid-template-columns:1fr;grid-template-rows:repeat(3,1fr);border-radius:16px;overflow:hidden;background:#254264}div{background:radial-gradient(circle at 74% 40%,#ffde93 0 9%,transparent 9.4%),linear-gradient(155deg,transparent 55%,#41609a 55%),linear-gradient(#6595dc,#fcb99a)}i{background:linear-gradient(90deg,#14244eda,#c79adc55)}strong{display:grid;place-items:center;letter-spacing:.16em;font-size:clamp(20px,6vw,34px)}.active article>*{grid-area:1/1/-1/-1}`,
    '한 칸에 겹치기',
    '레이어 펼치기',
    'article strong',
  ),
  make(
    'pen-01mb5hjgztc4tcwy9d59knt1n0',
    'michellebarker/pen/oNxNKRE',
    '서로 다른 높이로 튀는 팀 구슬',
    'graphics',
    '동료를 튀는 공으로 표현한 장면을 가상의 이니셜과 CSS 입체 음영으로 만들었다. 반발 높이를 바꿀 수 있다.',
    '<section>' +
      [...'WAVE'].map((c, i) => '<div style="--n:' + i + '"><i>' + c + '</i></div>').join('') +
      '</section>',
    `section{display:flex;justify-content:space-evenly;width:100%;height:min(53vh,300px);align-items:end;background:linear-gradient(transparent 90%,#86c6e222);border-bottom:2px solid #9eaec9}div{width:21%;position:relative}i{display:grid;place-items:center;color:#122438;font:bold clamp(23px,6vw,36px) system-ui;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 32% 24%,white,hsl(calc(var(--n)*65 + 25) 83% 68%) 43%,#18354c);animation:hop .79s calc(-.24s * var(--n)) infinite alternate cubic-bezier(.16,.62,.42,1)}.active i{animation:low .35s calc(-.14s * var(--n)) infinite alternate ease-out}@keyframes hop{from{transform:translateY(0) scaleY(.91)}to{transform:translateY(calc(-18vh - var(--n)*2vh))}}@keyframes low{from{transform:translateY(0) scaleY(.97)}to{transform:translateY(-20%)}}`,
    '낮게 튀기기',
    '높이 튀기기',
    'div:first-child i',
  ),
]
