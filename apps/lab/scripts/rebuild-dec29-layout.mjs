const base =
  '*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;background:#f2eee6;color:#1a303c;font:16px system-ui,sans-serif}main{width:min(88vw,520px);text-align:center}button{font:600 15px system-ui;cursor:pointer;border:0;border-radius:25px;color:#fff;background:#19313f;padding:12px 22px;margin-top:22px}button:focus-visible{outline:3px solid #ea663f;outline-offset:4px}output{display:block;font:14px monospace;margin-top:12px}'

export const examples = [
  {
    slug: 'pen-01mb0dyz782bxs3q6xh5trtesh',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/wvjpbMe',
    title: '반 칸씩 어긋나는 두 겹의 인쇄용 점 격자',
    section: 'background',
    reason:
      'CSS In Real Life의 마스킹 전 이중 점 패턴을 두 가지 잉크로 구분해 한쪽 격자의 가로·세로 배경 위치를 동시에 이동한다.',
    html: '<main><div></div><output>0 px × 0 px</output><button>두 번째 잉크 엇갈리기</button></main>',
    css:
      base +
      'div{--step:32px;--shift:0px;height:min(52vh,288px);background-color:#ffdd9f;background-image:radial-gradient(circle,#152c48 4px,transparent 4.6px),radial-gradient(circle,#eb502c 7px,transparent 7.6px);background-size:var(--step) var(--step);background-position:0 0,var(--shift) var(--shift);transition:background-position .32s}div.offset{--shift:calc(var(--step) / 2)}',
    js: `const layers=document.querySelector('div')
document.querySelector('button').onclick=e=>{
 const offset=layers.classList.toggle('offset')
 document.querySelector('output').textContent=offset?'16 px × 16 px':'0 px × 0 px'
 e.currentTarget.textContent=offset?'두 잉크 포개기':'두 번째 잉크 엇갈리기'
}`,
    expected: { selector: 'div.offset' },
  },
  {
    slug: 'pen-01mb0dz0n3fqq1n9nf52cj8azt',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/XWVvVpO',
    title: '화면 비율 미지원 환경에서 최소 높이로 이미지 잘림 줄이기',
    section: 'image',
    reason:
      'CSS In Real Life의 기능 쿼리 설명을 따라 원본 비율을 지원하는 기준 그림과 미지원 상태를 나란히 두고 최소 높이로 복구되는 배경 범위를 비교한다.',
    html: '<main><div><section>기준 그림<figure></figure></section><section>비율 미지원<figure class="fallback"></figure></section></div><button>최소 높이 적용</button></main>',
    css:
      base +
      'div{display:grid;grid-template-columns:1fr 1fr;gap:12px;font-weight:600}figure{margin:10px 0 0;min-height:96px;background:radial-gradient(ellipse 58% 50% at 27% 109%,#16384a 99%,transparent),radial-gradient(ellipse 83% 58% at 105% 97%,#397575 99%,transparent),radial-gradient(circle at 57% 27%,#ffe080 0 12%,transparent 12.6%),linear-gradient(#d76368,#f99463 65%,#f4d595);background-size:100% max(100%,96px);background-position:center}figure:before{content:"";display:block;height:27px}@supports(aspect-ratio:3/2){figure:not(.fallback){aspect-ratio:3/2;min-height:auto}}figure.fallback{min-height:0;transition:min-height .3s}figure.restored{min-height:96px}',
    js: `const sample=document.querySelector('.fallback')
document.querySelector('button').onclick=e=>{
 e.currentTarget.textContent=sample.classList.toggle('restored')?'최소 높이 해제':'최소 높이 적용'
}`,
    expected: { selector: 'figure.fallback.restored' },
  },
  {
    slug: 'pen-01mb0dz16rwszagxqwtrbnp1y3',
    canonicalUrl: 'https://codepen.io/una/pen/dyJRwvG',
    title: '네이티브 대화상자 열기와 닫기 후 초점 복귀',
    section: 'modal',
    reason:
      'CSS In Real Life에서 소개한 Una의 dialog 예제를 바탕으로 showModal과 close을 이용해 초점 이동과 선택 결과를 확인한다.',
    html: '<main><article><small>STUDIO / 12</small><h2>활판 인쇄 체험</h2><output>신청 전</output><button>신청 창 열기</button></article><dialog aria-labelledby="prompt"><div><h3 id="prompt">체험을 신청할까요?</h3><p>화요일 오후 2시 · 1명</p><button value="취소">취소</button> <button value="신청 완료">신청</button></div></dialog></main>',
    css:
      base +
      'body{background:#162f42}article{margin:auto;background:radial-gradient(circle at 90% 0,#fc7456 0 23%,transparent 23.3%),#f8dc95;max-width:360px;padding:32px 22px;text-align:left;border-radius:15px}h2{margin:26px 0 10px}dialog{color:inherit;border:0;border-radius:18px;padding:26px;background:#fffbf1}dialog[open]{animation:rise .25s ease-out}dialog::backdrop{background:#0c233abd}dialog button:first-of-type{color:inherit;background:#efdfcd}@keyframes rise{from{transform:translateY(28px);opacity:.1}}',
    js: `const modal=document.querySelector('dialog')
const opener=document.querySelector('article button')
opener.onclick=()=>{
 modal.returnValue=''
 modal.showModal()
}
for(const choice of modal.querySelectorAll('button')){
 choice.onclick=()=>modal.close(choice.value)
}
modal.onclose=()=>{
 document.querySelector('output').textContent=modal.returnValue||'창 닫음'
 opener.focus()
}`,
    expected: { selector: 'dialog[open] div' },
  },
  {
    slug: 'pen-01mb0dz1xgdg2p9xqz1gafezya',
    canonicalUrl: 'https://codepen.io/michellebarker/pen/abVpgaa',
    title: '부모 너비에 맞춰 세로 패딩으로 16대 9 유지하기',
    section: 'card',
    reason:
      'CSS In Real Life의 패딩 기법을 따라 컨테이너 폭을 변경하고 백분율 패딩이 만드는 실제 높이를 측정한다.',
    html: '<main><div><section><strong>16 / 9</strong></section></div><output></output><button>부모 폭 줄이기</button></main>',
    css:
      base +
      'div{width:min(86vw,90vh,490px);margin:auto;transition:width .32s}div.narrow{width:min(52vw,54vh,294px)}section{position:relative;height:0;padding-top:56.25%}strong{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:clamp(19px,6vw,36px);background:repeating-radial-gradient(ellipse at bottom left,#00c6a330 0 3px,transparent 4px 15px),linear-gradient(135deg,#17636b,#102331)}',
    js: `const outer=document.querySelector('div')
const inner=document.querySelector('section')
new ResizeObserver(()=>{
 document.querySelector('output').textContent=outer.offsetWidth+' px × 56.25% ≈ '+inner.offsetHeight+' px'
}).observe(outer)
document.querySelector('button').onclick=e=>{
 e.currentTarget.textContent=outer.classList.toggle('narrow')?'부모 폭 늘리기':'부모 폭 줄이기'
}`,
    expected: { selector: 'div.narrow section' },
  },
]
