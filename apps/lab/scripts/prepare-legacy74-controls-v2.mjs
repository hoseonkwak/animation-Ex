/* global document, window, getComputedStyle, console */
import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { URL, fileURLToPath } from 'node:url'
import { format, resolveConfig } from 'prettier'
import { chromium, expect } from '@playwright/test'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'
import { prepareLegacy74Controls } from './prepare-legacy74-controls.mjs'

const sourceRoot = 'content/legacy74-reconstructions'
const proofName = 'SELF_HOSTED_LEGACY74_CONTROLS_SECOND_BEHAVIOR_2026-12-10.json'
const hash = (value) => createHash('sha256').update(value).digest('hex')
const shellCss = `*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Arial,'Malgun Gothic',sans-serif}body{background:#f1f4f8;color:#26394d;padding:clamp(16px,4vw,36px)}main{max-width:850px;margin:auto}header{margin-bottom:23px}header small{font-size:11px;color:#6554aa}h1{font-size:clamp(24px,4vw,36px);line-height:1.3;margin:9px 0;word-break:keep-all;overflow-wrap:anywhere}header p{margin:6px 0;color:#536b80;font-size:13px;line-height:1.6}.scene{border:1px solid #d4dce5;background:white;padding:clamp(16px,4vw,28px);border-radius:18px;position:relative;overflow:hidden}p{line-height:1.7}button,input,select{font:inherit}button,select{padding:11px 16px;border:1px solid #acbccd;border-radius:9px;background:white;color:#26394d}button{cursor:pointer}button:hover{background:#e8eff9}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #eead51;outline-offset:3px}.caption{font-size:12px;color:#576f82}footer{margin-top:22px;font-size:12px;line-height:1.7;color:#6c7d8b}footer a{color:#5d4c9b}svg{display:block;max-width:100%}.controls{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}label{line-height:1.7}`
const landscape = (tone) =>
  `<svg viewBox="0 0 600 340" role="img" aria-label="직접 그린 ${tone === 'day' ? '낮' : '저녁'} 산과 호수"><rect width="600" height="340" fill="${tone === 'day' ? '#b7e1e8' : '#334868'}"/><circle cx="455" cy="75" r="34" fill="${tone === 'day' ? '#ffe6a5' : '#cbd8ee'}"/><path d="M0 215 110 87 250 237 370 123 600 224V340H0Z" fill="${tone === 'day' ? '#8ab29e' : '#3e5c73'}"/><path d="M0 270 165 138 350 278 482 183 600 265V340H0Z" fill="${tone === 'day' ? '#476e68' : '#263f58'}"/><path d="M0 275 Q170 250 310 282 T600 271V340H0Z" fill="${tone === 'day' ? '#83b8c3' : '#4c6785'}"/><path d="M30 306H190M360 316H550M218 293H342" stroke="${tone === 'day' ? '#c6e3e2' : '#7f94b1'}" stroke-width="3"/></svg>`
const specs = {
  shade: {
    slug: 'pen-01m9csrxk9f119msttxbs4cnxx',
    title: '위에서 끌어내리는 알림 패널',
    section: 'navigation',
    basis:
      '원문 HTML에 overscrollcontainer/overscrollarea 상단 패널과 toggle-overscroll/hide-overscroll 명령 버튼이 존재합니다. 브라우저 실험 API를 복원했다고 주장하지 않고 독립 포인터 드래그·열기·닫기 알림 패널로 구현합니다.',
    html: `<section class="scene"><div class="phone"><div class="pull-handle" tabindex="0" role="button" aria-label="아래로 끌거나 Enter로 알림 열기"><span></span></div><div class="city-art">${landscape('day')}</div><div class="phone-copy"><small>오늘의 작은 소식</small><h2>잠깐, 새로운 알림이 있어요.</h2><button class="open-shade" aria-expanded="false">알림 3개 열기</button></div><aside class="shade" aria-label="알림 패널" aria-hidden="true" inert><header><strong>새로운 소식</strong><button class="close-shade" aria-label="알림 패널 닫기">닫기 ×</button></header><article><time>09:10</time><h3>오늘의 작업</h3><p>새로운 애니메이션 스케치를 확인해보세요.</p></article><article><time>09:05</time><h3>함께 나눠요</h3><p>마음에 드는 움직임을 모아둘 수 있어요.</p></article><article><time>08:40</time><h3>잠시 쉬어가기</h3><p>창밖의 풍경도 천천히 바라보세요.</p></article></aside></div><p class="caption">맨 위 손잡이를 아래로 끌어 열고 위로 끌어 닫아보세요. 실험용 overscroll API 대신 새 포인터 동작으로 재구성했습니다.</p></section>`,
    css: `.phone{height:430px;width:min(430px,100%);margin:auto;border-radius:22px;background:#d9e5ec;position:relative;overflow:hidden;border:5px solid #2a3f53}.pull-handle{height:32px;position:absolute;top:0;left:0;right:0;z-index:5;display:grid;place-items:center;touch-action:none;cursor:ns-resize;background:#f5f9fda0}.pull-handle span{height:5px;width:58px;border-radius:9px;background:#526e86}.city-art{position:absolute;inset:20px 0 auto}.phone-copy{position:absolute;left:22px;right:22px;bottom:24px}.phone-copy h2{font-size:26px;line-height:1.3;margin:10px 0 20px}.phone-copy small{font-size:11px;letter-spacing:.1em}.shade{position:absolute;inset:0;z-index:4;background:#203449;color:white;padding:45px 18px 18px;transform:translateY(-103%);transition:transform .23s;overflow-y:auto}.shade[data-open=true]{transform:translateY(0)}.shade header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}.shade header button{font-size:12px;padding:7px 10px;border:0;background:#dbe5ee}.shade article{background:#314c65;border-radius:12px;padding:12px 15px;margin:10px 0}.shade time{font-size:10px;color:#b0c9df}.shade h3{font-size:15px;margin:6px 0}.shade p{font-size:12px;margin:0;color:#d4e0ec}@media(max-width:450px){.phone-copy h2{font-size:22px}.phone{height:430px}}`,
    js: `const phone=document.querySelector('.phone'),shade=document.querySelector('.shade'),open=document.querySelector('.open-shade'),handle=document.querySelector('.pull-handle');function reveal(on){shade.dataset.open=String(on);shade.setAttribute('aria-hidden',String(!on));shade.inert=!on;open.setAttribute('aria-expanded',String(on));phone.dataset.open=String(on)}open.addEventListener('click',()=>reveal(true));document.querySelector('.close-shade').addEventListener('click',()=>reveal(false));let start;handle.addEventListener('pointerdown',e=>{start=e.clientY;handle.setPointerCapture(e.pointerId)});handle.addEventListener('pointermove',e=>{if(start!==undefined){const delta=e.clientY-start;if(delta>65||delta< -55){reveal(delta>0);start=undefined}}});handle.addEventListener('pointerup',()=>start=undefined);handle.addEventListener('pointercancel',()=>start=undefined);handle.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();reveal(shade.dataset.open!=='true')}});document.addEventListener('keydown',e=>{if(e.key==='Escape')reveal(false)})`,
    check:
      'Trusted down/up pointer drags open and close the actual shade; close button/Escape and aria-expanded/inert remain consistent.',
  },
  spoiler: {
    slug: 'pen-01m9csrk75wsa3sy1f9waejr64',
    title: '필요할 때만 펼치는 스포일러 문구',
    section: 'text',
    basis:
      '확보된 원문은 반복된 문구 사이에 spoiler-span custom element를 배치하고 발견 문서가 스포일러 공개 동작으로 소개합니다. 원문 문구·컴포넌트 코드를 복사하지 않고 키보드로도 공개·숨김 가능한 새 버튼으로 제작합니다.',
    html: `<section class="scene story"><small>짧은 이야기</small><h2>문 너머에는 무엇이 있었을까요?</h2><p>바쁜 하루를 마치고 작은 문 앞에 도착했습니다. 열쇠를 돌리자 조용한 바람이 불어왔어요.</p><p>그 문 너머에는 <button class="spoiler" aria-expanded="false" aria-label="숨겨진 내용 표시"><span class="secret" aria-hidden="true">햇빛 가득한 작은 정원</span><span class="spoiler-hint">눌러서 확인</span></button>이 기다리고 있었습니다.</p><p class="caption">문구를 누르거나 Tab으로 선택한 뒤 Enter를 눌러보세요.</p></section>`,
    css: `.story{padding:clamp(22px,6vw,50px);background:#fcf8f0}.story small{letter-spacing:.12em;color:#9a784e;font-size:11px}.story h2{font-size:clamp(25px,4vw,33px);font-family:Georgia,'Malgun Gothic',serif;line-height:1.5}.story p{line-height:2.2}.spoiler{display:inline-block;vertical-align:middle;position:relative;max-width:100%;padding:5px 10px;background:#26394d;border-color:#26394d;line-height:1.5}.secret{display:block;filter:blur(6px);color:#e8d3a5;transition:filter .2s}.spoiler-hint{position:absolute;inset:0;display:grid;place-items:center;color:#f8f5e8;font-size:12px}.spoiler[aria-expanded=true]{background:#ecdfc2;border-color:#bda77b}.spoiler[aria-expanded=true] .secret{color:#533f22;filter:blur(0)}.spoiler[aria-expanded=true] .spoiler-hint{display:none}`,
    js: `const spoiler=document.querySelector('.spoiler');spoiler.addEventListener('click',()=>{const open=spoiler.getAttribute('aria-expanded')!=='true';spoiler.setAttribute('aria-expanded',String(open));spoiler.setAttribute('aria-label',open?'내용 다시 숨기기':'숨겨진 내용 표시');spoiler.querySelector('.secret').setAttribute('aria-hidden',String(!open))})`,
    check:
      'Native button click and keyboard Enter actually remove/reapply blur and update secret aria-hidden, not merely a status label.',
  },
  compare: {
    slug: 'pen-01m9csrhm1mxmnr8rrdebmp9j3',
    title: '선을 움직여 두 이미지를 비교하기',
    section: 'image',
    basis:
      '원문 HTML의 image-compare는 image-1/image-2 슬롯에 두 이미지를 넣습니다. 외부 사진과 원문 컴포넌트 대신 직접 그린 동일 풍경의 두 색조 SVG와 드래그·키보드 비교 입력을 제작합니다.',
    html: `<section class="scene"><div class="comparison" style="--position:50%"><div class="before-art">${landscape('night')}</div><div class="after-art">${landscape('day')}</div><span class="compare-label before-label">저녁 색조</span><span class="compare-label after-label">밝은 색조</span><div class="divider" aria-hidden="true"><span>↔</span></div></div><label class="compare-control">비교 경계 <input type="range" min="0" max="100" value="50" aria-label="이미지 비교 위치"><output>50%</output></label><p class="caption">그림 위를 끌거나 범위 입력에 키보드를 사용해보세요. 두 그림 모두 새 SVG로 제작했습니다.</p></section>`,
    css: `.comparison{position:relative;border-radius:13px;overflow:hidden;touch-action:none;cursor:ew-resize;aspect-ratio:600/340;background:#334868}.before-art,.after-art{position:absolute;inset:0}.after-art{clip-path:inset(0 calc(100% - var(--position)) 0 0)}.comparison svg{width:100%;height:100%}.divider{position:absolute;left:var(--position);top:0;bottom:0;width:3px;background:white;transform:translateX(-50%);box-shadow:0 0 8px #24394d80}.divider span{position:absolute;top:50%;left:50%;width:38px;height:38px;display:grid;place-items:center;transform:translate(-50%,-50%);background:white;color:#29475a;border-radius:50%}.compare-label{position:absolute;bottom:12px;color:white;background:#182d4490;padding:5px 9px;border-radius:6px;font-size:11px;pointer-events:none}.before-label{right:12px}.after-label{left:12px}.compare-control{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:20px 0}.compare-control input{flex:1;min-width:120px}.compare-control output{font-size:12px;width:35px}`,
    js: `const compare=document.querySelector('.comparison'),input=document.querySelector('input'),output=document.querySelector('output');function set(value){const next=Math.max(0,Math.min(100,value));input.value=String(next);compare.style.setProperty('--position',next+'%');output.value=Math.round(next)+'%'}input.addEventListener('input',()=>set(Number(input.value)));let dragging=false;function point(e){const rect=compare.getBoundingClientRect();set((e.clientX-rect.left)/rect.width*100)}compare.addEventListener('pointerdown',e=>{dragging=true;compare.setPointerCapture(e.pointerId);point(e)});compare.addEventListener('pointermove',e=>{if(dragging)point(e)});compare.addEventListener('pointerup',()=>dragging=false);compare.addEventListener('pointercancel',()=>dragging=false)`,
    check:
      'Trusted pointer drag and keyboard range input move the actual SVG clipping boundary while native input and displayed percentage agree.',
  },
  timeline: {
    slug: 'pen-01m9csrghj7h5a4mbnr07z1eyc',
    title: '시작·일시정지·탐색으로 다루는 애니메이션',
    section: 'image',
    basis:
      '원문 HTML에 start/pause/resume 버튼, min0 max1 step0.01 scrubber와 blob이 존재합니다. 원문 타임라인 코드가 아니라 새 Web Animations API 모핑 샘플에 이 제어 의미를 직접 연결합니다.',
    html: `<section class="scene"><div class="motion-stage"><div class="blob" aria-label="새로 그린 움직이는 도형"></div><div class="track"></div></div><div class="controls"><button data-action="start">처음부터 시작</button><button data-action="pause">일시정지</button><button data-action="resume">계속 재생</button></div><label class="scrub-label">진행 위치 <input type="range" min="0" max="1" step="0.01" value="0" aria-label="애니메이션 진행 위치"><output>0.00</output></label><p class="motion-status" aria-live="polite">재생을 시작해보세요.</p><p class="caption">새로 제작한 도형의 실제 애니메이션 시간과 연결되어 있습니다.</p></section>`,
    css: `.motion-stage{height:230px;background:#edf0fa;border-radius:13px;position:relative;overflow:hidden}.blob{width:78px;height:78px;position:absolute;left:20px;top:65px;background:#6b61b8;border-radius:50%;z-index:1;box-shadow:0 12px 25px #5c5a8c30}.track{height:2px;background:#b5bad7;position:absolute;left:25px;right:25px;top:170px}.controls button{font-size:13px}.scrub-label{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.scrub-label input{flex:1;min-width:120px}.scrub-label output{width:40px;font-variant-numeric:tabular-nums}.motion-status{font-size:13px;color:#4c5293;min-height:23px}`,
    js: `const blob=document.querySelector('.blob'),scene=document.querySelector('.scene'),range=document.querySelector('input'),output=document.querySelector('output'),status=document.querySelector('.motion-status');const distance=Math.max(60,document.querySelector('.motion-stage').clientWidth-118),duration=2400;const animation=blob.animate([{transform:'translateX(0) rotate(0deg)',borderRadius:'50%',background:'#6b61b8'},{transform:'translateX('+distance+'px) rotate(180deg)',borderRadius:'15%',background:'#ce8e61'}],{duration,iterations:Infinity,direction:'alternate',fill:'both'});animation.pause();animation.currentTime=0;function state(label){scene.dataset.playState=animation.playState;status.textContent=label}document.querySelector('[data-action=start]').addEventListener('click',()=>{animation.currentTime=0;animation.play();state('처음부터 재생하고 있습니다.')});document.querySelector('[data-action=pause]').addEventListener('click',()=>{animation.pause();state('현재 위치에서 멈췄습니다.')});document.querySelector('[data-action=resume]').addEventListener('click',()=>{animation.play();state('이어서 재생하고 있습니다.')});range.addEventListener('input',()=>{animation.pause();animation.currentTime=Number(range.value)*duration;state('선택한 진행 위치를 표시합니다.')});function sync(){const progress=animation.effect.getComputedTiming().progress??0;if(animation.playState==='running')range.value=String(progress);output.value=progress.toFixed(2);requestAnimationFrame(sync)}sync();Object.defineProperty(window,'__legacy74Timeline',{value:()=>Object.freeze({state:animation.playState,currentTime:animation.currentTime,progress:animation.effect.getComputedTiming().progress}),writable:false,configurable:false});state('재생을 시작해보세요.')`,
    check:
      'Start advances real WAAPI time; pause freezes it, scrub changes real shape transform and resume advances from that position.',
  },
  racer: {
    slug: 'pen-01m9csr7dj1bkas7km9zde550r',
    title: '사진 대신 새 SVG로 만든 레이서 선택',
    section: 'form',
    basis:
      '원문 HTML의 select-driver는 selectedcontent와 이미지·이름·팀색을 가진 option으로 구성됩니다. 실제 선수 사진·브랜드를 복사하지 않고 가상 레이서의 새 SVG 카드가 선택 값에 맞게 바뀌도록 제작합니다.',
    html: `<section class="scene driver-scene"><label for="driver">함께 달릴 샘플 레이서</label><select id="driver"><option value="17">17 · 지우 · 블루 차고</option><option value="28">28 · 세린 · 선셋 팀</option><option value="42">42 · 도윤 · 포레스트 랩</option></select><div class="driver-card"><div class="driver-picture"><svg viewBox="0 0 260 200" role="img" aria-label="직접 그린 샘플 레이서 헬멧"><path d="M12 175 248 46M-30 125 210 0" stroke="#ffffff30" stroke-width="28"/><path d="M61 165C60 120 64 47 130 42S203 96 200 158L177 177H83Z" fill="var(--team)" stroke="#ffffffc0" stroke-width="3"/><path d="M80 99Q133 75 184 97L179 127Q131 112 81 125Z" fill="#182939"/><path d="M87 147H175" stroke="#ffffffc0" stroke-width="5"/><circle cx="75" cy="130" r="8" fill="#f3f1e5"/><circle cx="185" cy="130" r="8" fill="#f3f1e5"/></svg></div><div class="driver-meta"><span class="race-number">17</span><div><h2 class="driver-name">지우</h2><p class="team-name">블루 차고</p></div></div></div><p class="caption">가상의 인물과 새 SVG 샘플입니다. 표준 select를 바꾸면 이름·번호·헬멧 색상이 함께 바뀝니다.</p></section>`,
    css: `.driver-scene{--team:#3f7cb9}.driver-scene select{width:100%;display:block;margin:12px 0 22px;background:#f1f4f8}.driver-card{width:min(390px,100%);margin:auto;border-radius:17px;overflow:hidden;border:1px solid #d6dde6;background:#eff3f6}.driver-picture{background:#20384b}.driver-picture svg{width:100%;max-height:230px}.driver-meta{display:flex;align-items:center;gap:18px;padding:21px}.race-number{font-size:42px;font-style:italic;font-weight:800;line-height:1;color:var(--team)}.driver-name{margin:0;font-size:27px}.team-name{margin:4px 0 0;color:#6b7b89;font-size:13px}`,
    js: `const samples={'17':{name:'지우',team:'블루 차고',color:'#3f7cb9'},'28':{name:'세린',team:'선셋 팀',color:'#c77251'},'42':{name:'도윤',team:'포레스트 랩',color:'#4e8b6e'}},select=document.querySelector('select'),scene=document.querySelector('.driver-scene');select.addEventListener('change',()=>{const sample=samples[select.value];scene.style.setProperty('--team',sample.color);scene.dataset.driver=select.value;document.querySelector('.driver-name').textContent=sample.name;document.querySelector('.team-name').textContent=sample.team;document.querySelector('.race-number').textContent=select.value})`,
    check:
      'Actual native select keyboard choice changes driver value, displayed name/number/team and the original sample helmet fill together.',
  },
}

export async function authorLegacy74ControlsV2(root) {
  const base = path.join(root, '.wrangler/conversion-74-2026-12-10'),
    inventory = JSON.parse(await fs.readFile(path.join(base, 'inventory.json'), 'utf8')).items
  const metadata = []
  for (const file of await fs.readdir(path.join(base, 'cache'))) {
    if (file.endsWith('.json'))
      metadata.push({
        file,
        ...JSON.parse(await fs.readFile(path.join(base, 'cache', file), 'utf8')),
      })
  }
  const plans = []
  for (const [key, spec] of Object.entries(specs)) {
    const item = inventory.find((row) => row.slug === spec.slug),
      source = metadata.find(
        (m) =>
          m.status === 200 && m.url.includes(item.preview.penId) && m.contentType.includes('html'),
      )
    if (!source) throw Error('SOURCE_REFERENCE_HTML_REQUIRED')
    const sourceBytes = await fs.readFile(
        path.join(base, 'cache', source.file.replace('.json', '.bin')),
      ),
      directory = path.join(root, sourceRoot, spec.slug)
    await fs.mkdir(directory, { recursive: true })
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${spec.title}</title><link rel="stylesheet" href="main.css"></head><body><main><header><small>재구성 예제</small><h1>${spec.title}</h1><p>확인된 핵심 동작을 새 코드와 샘플로 재제작했습니다.</p></header>${spec.html}<footer>독립 제작: Kwak Motion Lab · MIT<br>원본 화면 비교 미확인 · 외부 이미지와 원문 코드는 복사하지 않았습니다.<br><a href="${item.source.canonicalUrl}" target="_blank" rel="noreferrer noopener">원본 CodePen</a></footer></main><script src="main.js"></script></body></html>`
    const globals = ['document', 'window', 'requestAnimationFrame'].filter((name) =>
        new RegExp('\\b' + name + '\\b').test(spec.js),
      ),
      files = []
    for (const [file, content, parser] of [
      ['/index.html', html, 'html'],
      ['/main.css', shellCss + '\n' + spec.css, 'css'],
      ['/main.js', '/* global ' + globals.join(', ') + ' */\n' + spec.js, 'babel'],
    ]) {
      const formatted = await format(content, {
          ...(await resolveConfig(path.join(directory, file))),
          parser,
          endOfLine: 'lf',
        }),
        bytes = Buffer.from(formatted)
      await fs.writeFile(path.join(directory, file), bytes)
      files.push({ path: file, sha256: hash(bytes), bytes: bytes.length })
    }
    plans.push({
      slug: spec.slug,
      penId: item.preview.penId,
      title: spec.title,
      kind: 'authored',
      author: 'Kwak Motion Lab',
      sourceCodeCopied: false,
      sourceCanonicalUrl: item.source.canonicalUrl,
      referenceCreator: item.source.creatorName,
      licenseCode: 'MIT',
      label: '재구성 예제',
      referenceStatus: 'not-verified',
      notice:
        '핵심 동작을 확인해 새 HTML·CSS·JavaScript와 샘플로 재제작했습니다. 원본 코드·외부 이미지는 복사하지 않았으며 원본 화면과의 동일성은 검증하지 않았습니다.',
      basis: spec.basis,
      sourceMaterials: [
        {
          sourceUrl: source.url,
          sourceSha256: hash(sourceBytes),
          observedPenUrl: item.source.canonicalUrl,
          title: spec.title,
          summary: spec.basis,
          referenceOnly: true,
          serviceAssetReuse: false,
        },
      ],
      runtimeOrigins: [],
      legacy74ControlsV2: { behaviorKey: key, suggestedSection: spec.section },
      semanticCheck: spec.check,
      files,
      sourceSignature: hash(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
    })
  }
  await fs.writeFile(
    path.join(root, sourceRoot, 'SECOND_PLAN.json'),
    JSON.stringify({ decision: 'D-080', items: plans }, null, 2) + '\n',
  )
  return plans
}

export async function prepareLegacy74ControlsV2({ root, stage }) {
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRoot, 'SECOND_PLAN.json'), 'utf8'),
  ).items
  return prepareLegacy74Controls({ root, stage, plans })
}

export async function mergeLegacy74SecondFeatureProofs(base, root) {
  const additional = JSON.parse(
    await fs.readFile(path.join(root, '../../docs/evidence', proofName), 'utf8'),
  )
  const plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'SECOND_PLAN.json'), 'utf8'),
    ).items,
    newSlugs = new Set(plans.map((plan) => plan.slug)),
    oldSlugs = new Set(base.items.map((row) => row.slug))
  if (
    !base.complete ||
    !additional.complete ||
    additional.items.length !== plans.length * 4 ||
    additional.items.some((row) => oldSlugs.has(row.slug) || !newSlugs.has(row.slug))
  )
    throw Error('INVALID_LEGACY74_SECOND_FEATURE_PROOF')
  return { ...base, items: [...base.items, ...additional.items] }
}

async function semantic(page, frame, key) {
  const style = (selector, property) =>
    frame.locator(selector).evaluate((element, p) => getComputedStyle(element)[p], property)
  if (key === 'shade') {
    await frame.locator('.open-shade').click()
    await expect(frame.locator('.shade')).toHaveAttribute('aria-hidden', 'false')
    await expect(frame.locator('.open-shade')).toHaveAttribute('aria-expanded', 'true')
    await frame.locator('.close-shade').click()
    await expect(frame.locator('.shade')).toHaveAttribute('aria-hidden', 'true')
    await page.waitForTimeout(260)
    const rect = await frame.locator('.pull-handle').boundingBox()
    await page.mouse.move(rect.x + rect.width / 2, rect.y + 10)
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width / 2, rect.y + 110, { steps: 10 })
    await page.mouse.up()
    await expect(frame.locator('.shade')).toHaveAttribute('data-open', 'true')
    expect(await frame.locator('.shade').evaluate((el) => el.inert)).toBe(false)
    await page.mouse.move(rect.x + rect.width / 2, rect.y + 18)
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width / 2, rect.y - 75, { steps: 10 })
    await page.mouse.up()
    await expect(frame.locator('.shade')).toHaveAttribute('data-open', 'false')
    expect(await frame.locator('.shade').evaluate((el) => el.inert)).toBe(true)
    await frame.locator('.open-shade').click()
    await page.keyboard.press('Escape')
    await expect(frame.locator('.shade')).toHaveAttribute('aria-hidden', 'true')
    await frame.locator('.open-shade').click()
    return {
      buttonOpenClose: true,
      trustedDragOpens: true,
      trustedDragCloses: true,
      escapeCloses: true,
      inert: false,
      transform: await style('.shade', 'transform'),
    }
  }
  if (key === 'spoiler') {
    const before = await style('.secret', 'filter')
    await frame.locator('.spoiler').click()
    await expect(frame.locator('.secret')).toHaveAttribute('aria-hidden', 'false')
    expect(before).toBe('blur(6px)')
    await expect.poll(() => style('.secret', 'filter')).toBe('blur(0px)')
    await page.keyboard.press('Enter')
    await expect(frame.locator('.secret')).toHaveAttribute('aria-hidden', 'true')
    await page.keyboard.press('Enter')
    await expect(frame.locator('.spoiler')).toHaveAttribute('aria-expanded', 'true')
    await page.waitForTimeout(220)
    return { mouseReveals: true, keyboardToggles: true, filter: await style('.secret', 'filter') }
  }
  if (key === 'compare') {
    const rect = await frame.locator('.comparison').boundingBox(),
      before = await style('.after-art', 'clipPath')
    await page.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5)
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width * 0.83, rect.y + rect.height * 0.5, { steps: 12 })
    await page.mouse.up()
    expect(Number(await frame.locator('input').inputValue())).toBeGreaterThan(75)
    const dragged = await style('.after-art', 'clipPath')
    expect(dragged).not.toBe(before)
    await frame.locator('input').focus()
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowRight')
    expect(await frame.locator('input').inputValue()).toBe('1')
    return {
      pointerBoundary: dragged,
      keyboardValue: '1',
      finalClip: await style('.after-art', 'clipPath'),
    }
  }
  if (key === 'timeline') {
    const state = () => frame.locator('.scene').evaluate(() => window.__legacy74Timeline())
    await frame.locator('[data-action=start]').click()
    await expect.poll(async () => (await state()).currentTime).toBeGreaterThan(100)
    await frame.locator('[data-action=pause]').click()
    // pause() settles asynchronously on the animation timeline. Observe stability first.
    await expect
      .poll(async () => {
        const first = (await state()).currentTime
        await page.waitForTimeout(70)
        return (await state()).currentTime === first
      })
      .toBe(true)
    const paused = await state()
    expect(paused.state).toBe('paused')
    await page.waitForTimeout(160)
    expect((await state()).currentTime).toBeCloseTo(paused.currentTime, 2)
    const before = await style('.blob', 'transform')
    await frame.locator('input').focus()
    await page.keyboard.press('End')
    const scrubbed = await state()
    expect(scrubbed.currentTime).toBeCloseTo(2400, 0)
    expect(await style('.blob', 'transform')).not.toBe(before)
    await frame.locator('[data-action=resume]').click()
    await expect
      .poll(async () => (await state()).currentTime)
      .toBeGreaterThan(scrubbed.currentTime + 80)
    return {
      paused,
      scrubbed,
      resumed: await state(),
      transform: await style('.blob', 'transform'),
    }
  }
  if (key === 'racer') {
    const before = await style('.race-number', 'color')
    await frame.locator('select').focus()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await expect(frame.locator('select')).toHaveValue('42')
    await expect(frame.locator('.driver-name')).toHaveText('도윤')
    await expect(frame.locator('.race-number')).toHaveText('42')
    expect(await style('.race-number', 'color')).not.toBe(before)
    expect(await style('.driver-picture svg path:nth-child(2)', 'fill')).toBe('rgb(78, 139, 110)')
    return {
      selected: '42',
      name: '도윤',
      team: '포레스트 랩',
      helmetFill: await style('.driver-picture svg path:nth-child(2)', 'fill'),
    }
  }
  throw Error('MISSING_SPECIFIC_SEMANTIC_CHECK')
}

export async function verifyLegacy74ControlsV2({ root, stage, catalog }) {
  const origin = 'http://127.0.0.1:5177',
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'SECOND_PLAN.json'), 'utf8'),
    ).items
  const report = {
    checkedAt: new Date().toISOString(),
    validator: 'legacy74-source-specific-second-native-v1',
    referenceStatus: 'not-verified',
    visual: 'not-applicable',
    publication: 'not-published-awaiting-parent-common-gate',
    complete: false,
    networkPolicy: {
      allowedOrigin: origin,
      allowedMethods: ['GET', 'HEAD'],
      allOtherNetworkBlocked: true,
    },
    metadataContracts: await auditOfflineControlsMetadata(stage, catalog, plans),
    items: [],
  }
  for (const plan of plans) {
    const item = catalog[plan.slug]
    for (const file of plan.files) {
      const bytes = await fs.readFile(path.join(root, sourceRoot, plan.slug, file.path))
      expect(hash(bytes)).toBe(file.sha256)
      expect(bytes.length).toBe(file.bytes)
    }
    for (const file of item.hashes) {
      const bytes = await fs.readFile(
        path.join(stage, 'runtime', plan.slug, item.version, file.path),
      )
      expect(hash(bytes)).toBe(file.sha256)
      expect(bytes.length).toBe(file.bytes)
    }
  }
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, origin)
      if (url.pathname.startsWith('/host/')) {
        const slug = url.pathname.slice(6),
          item = catalog[slug]
        if (!item) throw Error('UNKNOWN_HOST')
        res.setHeader('content-type', 'text/html')
        res.end(
          `<style>body{margin:0}iframe{width:100%;height:100vh;border:0;display:block}</style><iframe sandbox="allow-scripts" src="/runtime/${slug}/${item.version}/index.html"></iframe>`,
        )
        return
      }
      const [, , slug, version, ...parts] = url.pathname.split('/'),
        item = catalog[slug],
        file = '/' + parts.join('/')
      if (!item || item.version !== version || !item.files.includes(file))
        throw Error('NOT_ALLOWED')
      res.setHeader(
        'content-type',
        file.endsWith('.js')
          ? 'text/javascript'
          : file.endsWith('.css')
            ? 'text/css'
            : file.endsWith('.html')
              ? 'text/html'
              : 'text/plain',
      )
      res.setHeader(
        'content-security-policy',
        internalPreviewPolicy(`${origin}/runtime/${slug}/${version}/`, []),
      )
      res.setHeader('access-control-allow-origin', '*')
      res.end(await fs.readFile(path.join(stage, url.pathname)))
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((resolve) => server.listen(5177, '127.0.0.1', resolve))
  const browser = await chromium.launch({ headless: true })
  try {
    for (const plan of plans)
      for (const [width, height] of [
        [1280, 800],
        [390, 844],
      ])
        for (const run of [1, 2]) {
          const item = catalog[plan.slug],
            errors = [],
            blockedRequests = [],
            context = await browser.newContext({ viewport: { width, height } }),
            page = await context.newPage()
          page.on('pageerror', (e) => errors.push(e.message))
          page.on('console', (m) => {
            if (m.type() === 'error') errors.push(m.text())
          })
          await page.route('**/*', (route) => {
            const req = route.request()
            if (new URL(req.url()).origin === origin && ['GET', 'HEAD'].includes(req.method()))
              return route.continue()
            blockedRequests.push({ url: req.url(), method: req.method() })
            return route.abort()
          })
          const row = {
            slug: plan.slug,
            version: item.version,
            sourceSignature: plan.sourceSignature,
            artifactSha256: hash(JSON.stringify(item.hashes)),
            sourceCheckedAt: report.checkedAt,
            width,
            height,
            run,
            sandbox: 'allow-scripts',
            check: plan.semanticCheck,
            errors,
            blockedRequests,
            passed: false,
          }
          try {
            await page.goto(origin + '/host/' + plan.slug)
            const frame = page.frameLocator('iframe')
            await expect(frame.locator('h1')).toBeVisible()
            const first = await page.locator('iframe').screenshot()
            row.firstCaptureSha256 = hash(first)
            row.observation = await semantic(page, frame, plan.legacy74ControlsV2.behaviorKey)
            await page.waitForTimeout(280)
            const after = await page.locator('iframe').screenshot()
            row.afterCaptureSha256 = hash(after)
            expect(row.afterCaptureSha256).not.toBe(row.firstCaptureSha256)
            row.geometry = await frame.locator('body').evaluate((el) => ({
              documentWidth: document.documentElement.scrollWidth,
              bodyWidth: el.scrollWidth,
              viewport: window.innerWidth,
              scene: (() => {
                const r = document.querySelector('.scene').getBoundingClientRect()
                return { x: r.x, y: r.y, width: r.width, height: r.height }
              })(),
            }))
            row.overflow =
              row.geometry.documentWidth > width + 1 || row.geometry.bodyWidth > width + 1
            expect(row.overflow).toBe(false)
            expect(errors).toEqual([])
            expect(blockedRequests).toEqual([])
            const evidence = path.join(stage, 'evidence')
            await fs.mkdir(evidence, { recursive: true })
            await fs.writeFile(path.join(evidence, `${plan.slug}-${width}-${run}-first.png`), first)
            await fs.writeFile(path.join(evidence, `${plan.slug}-${width}-${run}-after.png`), after)
            row.passed = true
          } catch (error) {
            row.failure = error.message
          }
          report.items.push(row)
          await context.close()
          await fs.writeFile(
            path.join(stage, 'BEHAVIOR.json'),
            JSON.stringify(report, null, 2) + '\n',
          )
        }
    report.complete =
      report.items.length === plans.length * 4 && report.items.every((row) => row.passed)
    await fs.writeFile(path.join(stage, 'BEHAVIOR.json'), JSON.stringify(report, null, 2) + '\n')
    return report
  } finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve('apps/lab'),
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/controls/second-stage')
  if (process.argv.includes('author')) await authorLegacy74ControlsV2(root)
  const catalog = await prepareLegacy74ControlsV2({ root, stage })
  await fs.writeFile(path.join(stage, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
  if (process.argv.includes('verify')) {
    const report = await verifyLegacy74ControlsV2({ root, stage, catalog })
    console.log(
      JSON.stringify({
        complete: report.complete,
        passed: report.items.filter((row) => row.passed).length,
        total: report.items.length,
        failures: report.items
          .filter((row) => !row.passed)
          .map((row) => ({ slug: row.slug, width: row.width, run: row.run, failure: row.failure })),
      }),
    )
    if (!report.complete) process.exitCode = 1
  }
}
