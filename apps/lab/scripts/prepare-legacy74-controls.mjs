/* global document, window, getComputedStyle, console */
import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { URL, fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { chromium, expect } from '@playwright/test'
import { format, resolveConfig } from 'prettier'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const sourceRelative = 'content/legacy74-reconstructions'
const fullLicense = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n`
const commonCss = `*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Arial,'Malgun Gothic',sans-serif}body{background:#edf3f7;color:#172d40;padding:clamp(14px,4vw,40px)}main{width:min(960px,100%);margin:auto}header{margin-bottom:20px}h1{font-size:clamp(23px,4vw,38px);line-height:1.25;margin:8px 0}p{line-height:1.6}header p{color:#526879;margin:7px 0;font-size:14px}.badge{color:#5162b5;font-weight:bold;font-size:12px}.scene{position:relative;background:white;border:1px solid #d5e1e8;border-radius:20px;padding:clamp(16px,4vw,30px);overflow:hidden}button,input,select{font:inherit}button,select{border:1px solid #b5c8d5;border-radius:10px;padding:10px 14px;background:white;color:#173a52}button{cursor:pointer}button:hover{background:#e0eef9}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #ed8d42;outline-offset:3px}label{line-height:1.5}.tools{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:18px 0}input[type=range]{width:min(260px,100%)}output{font-variant-numeric:tabular-nums}.caption{font-size:13px;color:#526879;margin-top:16px}footer{font-size:12px;line-height:1.6;color:#5d6c77;margin:20px 0}svg{max-width:100%}a{color:#3154ae}@media(max-width:500px){.scene{border-radius:14px}.tools{gap:9px}button,select{max-width:100%}}`

const definitions = {
  AmEYvZ: {
    html: `<section class="scene"><div class="cursor-grid">${['default', 'pointer', 'text', 'crosshair', 'grab', 'zoom-in', 'wait', 'not-allowed'].map((c) => `<div tabindex="0" data-cursor="${c}" style="cursor:${c}"><strong>${c}</strong><span>이 영역에 포인터를 올려보세요</span></div>`).join('')}</div><p class="current" aria-live="polite">현재 커서: default</p></section>`,
    css: `.cursor-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.cursor-grid>div{min-height:100px;padding:18px;border-radius:12px;background:#eaf0fd}.cursor-grid>div:hover,.cursor-grid>div:focus{background:#bccbf8;outline:3px solid #596bbb}.cursor-grid span{display:block;font-size:12px;line-height:1.5;margin-top:10px}.current{font-weight:bold}@media(max-width:450px){.cursor-grid>div{min-height:95px;padding:12px}}`,
    js: `document.querySelectorAll('[data-cursor]').forEach(el=>{for(const event of ['pointerenter','focus'])el.addEventListener(event,()=>{document.querySelector('.current').textContent='현재 커서: '+el.dataset.cursor})})`,
    check:
      'Actual hover exposes the matching CSS cursor on the same sample that highlights on hover.',
  },
  bNVEEez: {
    html: `<section class="scene"><label>글자 크기 <input id="font-size" type="range" min="18" max="72" value="28"><output>28px</output></label><p class="type-sample">Letters find<br>their breathing room.</p><p class="caption">작은 글자는 읽기 편하게, 큰 글자는 더 밀도 있게. 새 clamp 자간 실험입니다.</p></section>`,
    css: `.type-sample{--size:28px;font-size:var(--size);font-weight:800;line-height:1.08;letter-spacing:clamp(-2.8px,calc(1.5px - var(--size)*.06),.6px);overflow-wrap:anywhere;padding:40px 0;color:#304b7b}.scene label{display:flex;flex-wrap:wrap;gap:12px;align-items:center}`,
    js: `const range=document.querySelector('#font-size');range.addEventListener('input',()=>{document.querySelector('.type-sample').style.setProperty('--size',range.value+'px');document.querySelector('output').value=range.value+'px'})`,
    check: 'Keyboard-adjusted range changes the actual sample font-size and clamp letter-spacing.',
  },
  QwErrOg: {
    html: `<section class="scene sun-scene"><div class="sun" aria-hidden="true">☀</div><div class="sun-box">빛과 그림자</div><p class="caption">빛을 움직여 상자의 그림자 방향을 바꿔보세요.</p></section>`,
    css: `.sun-scene{height:390px;background:#18283c;touch-action:none;color:white}.sun{position:absolute;left:70%;top:20%;font-size:42px;color:#ffe29a;filter:drop-shadow(0 0 16px #ffbe55);transform:translate(-50%,-50%);pointer-events:none}.sun-box{position:absolute;left:50%;top:55%;transform:translate(-50%,-50%);width:140px;height:110px;display:grid;place-items:center;background:#e6a765;border-radius:15px;color:#513c29;font-weight:bold;box-shadow:-22px 22px 16px #060b1480}.sun-scene .caption{color:#dce3ec;position:absolute;bottom:15px;left:20px;right:20px}`,
    js: `const scene=document.querySelector('.sun-scene'),sun=document.querySelector('.sun'),box=document.querySelector('.sun-box');scene.addEventListener('pointermove',e=>{const r=scene.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;sun.style.left=x+'px';sun.style.top=y+'px';box.style.boxShadow=((r.width*.5-x)*.15)+'px '+((r.height*.55-y)*.15)+'px 20px #0009';scene.dataset.light=x.toFixed(1)+','+y.toFixed(1)})`,
    check:
      'Trusted pointer movement relocates the sun and changes the actual box shadow relative to that light.',
  },
  emzVbPa: {
    html: `<section class="scene"><div class="scroll-stage"><div class="light-line">고정된 빛</div><div class="scroll-inner"><article class="distance-box">거리와 농도</article><p>스크롤해 광원에서 멀어져 보세요.</p></div></div></section>`,
    css: `.scroll-stage{position:relative;height:350px;overflow-y:auto;overscroll-behavior:contain;background:#f7ede1;border-radius:12px}.scroll-inner{height:900px;padding:220px 25px 0}.light-line{position:sticky;top:40px;text-align:center;height:25px;color:#9b6d21;background:#ffecbc;border-top:3px solid #eac359;z-index:1}.distance-box{width:160px;height:110px;margin:0 auto;background:#bb6e59;border-radius:12px;display:grid;place-items:center;color:white;font-weight:bold}.scroll-inner p{text-align:center;margin-top:95px}`,
    js: `const stage=document.querySelector('.scroll-stage'),box=document.querySelector('.distance-box');function draw(){const distance=190-stage.scrollTop;box.style.boxShadow='0 '+(distance*.12)+'px '+(15+Math.abs(distance)*.05)+'px rgba(70,35,20,'+(Math.max(.08,.42-Math.abs(distance)/900))+')';box.dataset.distance=String(distance)}stage.addEventListener('scroll',draw);draw()`,
    check:
      'Actual inner scrolling changes the showcased shadow distance and alpha, not only page position.',
  },
  KwMRQbL: {
    html: `<section class="scene"><div class="scroll-stage"><div class="light-line">화면의 중심 광원</div><div class="scroll-inner"><article class="direction-box">위에서 아래로</article><p>박스가 빛을 지나가면 그림자가 뒤집힙니다.</p></div></div></section>`,
    css: `.scroll-stage{position:relative;height:350px;overflow-y:auto;overscroll-behavior:contain;background:#dae5e6;border-radius:12px}.scroll-inner{height:900px;padding:220px 20px 0}.light-line{position:sticky;top:150px;text-align:center;height:20px;border-top:2px dashed #8b9c9d;color:#516164}.direction-box{width:150px;height:100px;margin:auto;display:grid;place-items:center;background:#376b70;color:white;border-radius:10px;font-weight:bold}.scroll-inner p{text-align:center;margin-top:85px}`,
    js: `const stage=document.querySelector('.scroll-stage'),box=document.querySelector('.direction-box');function draw(){const y=(100-stage.scrollTop)*.22;box.style.boxShadow='0 '+y+'px 18px #213c4770';box.dataset.shadowY=String(y)}stage.addEventListener('scroll',draw);draw()`,
    check:
      'Actual inner scrolling changes the signed shadow offset from below the original box to above it.',
  },
  dPGJZeO: {
    html: `<section class="scene"><div class="product-row"><button class="row-open">샘플 노트북<br><small>상세 정보 열기</small></button><button class="favorite" aria-label="즐겨찾기" aria-pressed="false">☆</button><button class="cart" aria-label="장바구니 담기">담기</button></div><p class="row-detail" hidden>연습용 종이 노트, 80쪽, 자연색 표지</p><p class="status" aria-live="polite">독립된 세 버튼을 선택해보세요.</p></section>`,
    css: `.product-row{display:grid;grid-template-columns:minmax(0,1fr) 52px 64px;gap:8px;border:1px solid #bdcbd0;padding:12px;border-radius:15px;background:#e9f1ee}.row-open{text-align:left;background:transparent;border:0;min-width:0}.row-open small{font-size:12px;color:#526879}.favorite{font-size:26px;padding:4px;color:#aa7830}.favorite[aria-pressed=true]{background:#fff1c6}.cart{padding:8px}.row-detail{padding:18px;background:#faf0da;border-radius:10px}.status{min-height:45px}`,
    js: `const status=document.querySelector('.status');document.querySelector('.favorite').addEventListener('click',e=>{const on=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',String(on));e.currentTarget.textContent=on?'★':'☆';status.textContent=on?'즐겨찾기에 저장했습니다.':'즐겨찾기에서 제거했습니다.'});document.querySelector('.cart').addEventListener('click',()=>{status.textContent='장바구니에 샘플 노트를 담았습니다.'});document.querySelector('.row-open').addEventListener('click',()=>{const p=document.querySelector('.row-detail');p.hidden=!p.hidden;status.textContent=p.hidden?'상세 정보를 닫았습니다.':'상세 정보를 열었습니다.'})`,
    check:
      'Favorite, cart and detail are independent native buttons without invalid interactive nesting.',
  },
  ogjOjyd: {
    html: `<section class="scene"><div class="transition-panel" data-step="0"><div class="slide-shape"></div><span class="panel-caption">아침의 정원</span></div><button class="next">영역 안에서 전환</button><p class="caption">새 CSS 전환으로 영역 경계를 재구성했습니다. 원본 scoped View Transition API의 복구는 아닙니다.</p></section>`,
    css: `.transition-panel{height:250px;border-radius:70px 14px;overflow:hidden;background:#d8e8c8;position:relative;margin-bottom:20px;isolation:isolate;transition:background .35s}.slide-shape{position:absolute;width:180px;height:180px;left:10%;top:35px;border-radius:50%;background:#65996d;transition:transform .35s,background .35s}.transition-panel[data-step="1"]{background:#c9d8ed}.transition-panel[data-step="1"] .slide-shape{transform:translateX(110px) rotate(45deg);background:#5474a0}.panel-caption{position:absolute;bottom:18px;left:25px;color:#143d3f;font-weight:bold}.next{width:100%}@media(max-width:450px){.transition-panel[data-step="1"] .slide-shape{transform:translateX(90px) rotate(45deg)}}`,
    js: `document.querySelector('.next').addEventListener('click',()=>{const panel=document.querySelector('.transition-panel'),on=panel.dataset.step==='0';panel.dataset.step=on?'1':'0';document.querySelector('.panel-caption').textContent=on?'저녁의 정원':'아침의 정원'})`,
    check:
      'Actual inner scene changes while rounded overflow clipping keeps the transition inside its own panel.',
  },
  ZYbgBxx: {
    html: `<section class="scene"><div class="focus-list"><div class="focus-ring" aria-hidden="true"></div><button>홈 화면</button><button>작업 모음</button><button>연락하기</button></div><p class="caption">Tab으로 이동해보세요. 원문 floating focus 설명을 독립 DOM 위치 연결로 재구성했습니다.</p></section>`,
    css: `.focus-list{position:relative;display:flex;flex-direction:column;gap:18px;padding:10px}.focus-list button{width:100%;height:65px;text-align:left;padding-left:24px;background:#f4f0e9;border:1px solid #d7d0c3;z-index:1}.focus-list button:focus-visible{outline:none}.focus-ring{position:absolute;border:3px solid #8951bc;border-radius:13px;left:8px;right:8px;top:8px;height:69px;z-index:2;pointer-events:none;transition:top .16s}.focus-list button:focus{background:#e3d8f0}`,
    js: `const list=document.querySelector('.focus-list'),ring=document.querySelector('.focus-ring');list.querySelectorAll('button').forEach(button=>button.addEventListener('focus',()=>{ring.style.top=(button.offsetTop-2)+'px';ring.style.height=(button.offsetHeight+4)+'px';ring.dataset.target=button.textContent}))`,
    check: 'Trusted Tab changes focus and moves the floating ring to that exact native button.',
  },
  PwGPJOB: {
    html: `<section class="scene"><label for="target-choice">사격장 목표 선택</label><select id="target-choice"><option value="red">빨강 과녁</option><option value="blue">파랑 과녁</option><option value="gold">노랑 과녁</option></select><div class="targets" role="group" aria-label="과녁으로 선택">${['red', 'blue', 'gold'].map((c, i) => `<button class="target ${c}" data-value="${c}" aria-label="${['빨강', '파랑', '노랑'][i]} 과녁 선택" aria-pressed="${i === 0}"><span></span></button>`).join('')}</div><p class="selection" aria-live="polite">선택: 빨강 과녁</p></section>`,
    css: `select{display:block;width:100%;margin:12px 0}.targets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;padding:25px 0}.target{aspect-ratio:1;max-width:160px;border-radius:50%;border:4px solid white;background:repeating-radial-gradient(circle,#fff 0 12%,#ba4e49 12% 23%);position:relative;padding:0;box-shadow:0 0 0 2px #c2cdd3}.target.blue{background:repeating-radial-gradient(circle,#fff 0 12%,#447daf 12% 23%)}.target.gold{background:repeating-radial-gradient(circle,#fff 0 12%,#c6a23b 12% 23%)}.target[aria-pressed=true] span{display:block;position:absolute;left:43%;top:43%;width:14%;height:14%;border-radius:50%;background:#14252d;box-shadow:0 0 0 5px #ffffffa0}.target:hover{filter:brightness(1.1)}`,
    js: `const select=document.querySelector('select');function render(){document.querySelectorAll('.target').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===select.value)));document.querySelector('.selection').textContent='선택: '+select.options[select.selectedIndex].text}document.querySelectorAll('.target').forEach(b=>b.addEventListener('click',()=>{select.value=b.dataset.value;render()}));select.addEventListener('change',render)`,
    check:
      'Visual target input changes native select value and only the selected target receives the shot indicator.',
  },
  RNKgMEe: {
    html: `<section class="scene"><div class="sequence" role="group" aria-label="멜로디 패턴">${Array.from({ length: 8 }, (_, i) => `<button data-step="${i}" aria-pressed="${i % 2 === 0}" aria-label="${i + 1}번 음">${i + 1}</button>`).join('')}</div><button class="play" aria-pressed="false">패턴 재생</button><p class="audio-state" aria-live="polite">재생을 눌러 독립 제작한 합성음을 들어보세요.</p><p class="caption">원본 HYPERBLAM 코드·음원을 가져오지 않았습니다. Web Audio로 새로 작성한 음악 패턴입니다.</p></section>`,
    css: `.sequence{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:25px}.sequence button{height:74px;border:2px solid #b5c4cf;font-size:23px}.sequence button[aria-pressed=true]{background:#554ca1;color:white}.sequence button[data-current=true]{box-shadow:0 0 0 4px #eca052;transform:translateY(-3px)}.play{width:100%}.audio-state{min-height:45px}`,
    js: `let audio,timer,step=0;const scene=document.querySelector('.scene'),buttons=[...document.querySelectorAll('[data-step]')],play=document.querySelector('.play');buttons.forEach(b=>b.addEventListener('click',()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'))));function tick(){buttons.forEach((b,i)=>b.dataset.current=String(i===step));if(buttons[step].getAttribute('aria-pressed')==='true'){const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=[262,294,330,349,392,440,494,523][step];g.gain.setValueAtTime(.12,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.18);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.2)}scene.dataset.tick=String(Number(scene.dataset.tick||0)+1);step=(step+1)%8}play.addEventListener('click',async()=>{if(timer){clearInterval(timer);timer=null;play.textContent='패턴 재생';play.setAttribute('aria-pressed','false');scene.dataset.playing='false';document.querySelector('.audio-state').textContent='재생을 멈췄습니다.';buttons.forEach(b=>b.dataset.current='false');return}try{audio??=new AudioContext();await audio.resume();tick();timer=setInterval(tick,260);scene.dataset.playing='true';scene.dataset.audioState=audio.state;play.textContent='재생 멈추기';play.setAttribute('aria-pressed','true');document.querySelector('.audio-state').textContent='직접 만든 패턴을 합성음으로 재생 중입니다.'}catch{document.querySelector('.audio-state').textContent='이 브라우저에서는 Web Audio를 사용할 수 없습니다.';scene.dataset.audioState='unavailable'}});window.addEventListener('pagehide',()=>{if(timer)clearInterval(timer);audio?.close()})`,
    check:
      'Trusted gesture starts an active WebAudio synth and step timeline; stopping halts the actual tick count. No original audio claim.',
  },
  XJpKqXm: {
    html: `<section class="scene pointer-css"><div class="pointer-dot" aria-hidden="true"></div><h2>CSS가 포인터를 따라갑니다</h2><p>이 영역 안에서 마우스나 터치를 움직여보세요.</p><output>x: 50% · y: 50%</output></section>`,
    css: `.pointer-css{--x:50%;--y:50%;height:350px;background:radial-gradient(circle at var(--x) var(--y),#fbdbb3,transparent 55%),#d6dfee;touch-action:none}.pointer-dot{position:absolute;left:var(--x);top:var(--y);width:45px;height:45px;background:#4659a0;border:6px solid white;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none}.pointer-css h2{font-size:22px;margin-top:130px}.pointer-css output{font-size:13px}`,
    js: `const scene=document.querySelector('.pointer-css');scene.addEventListener('pointermove',e=>{const r=scene.getBoundingClientRect(),x=Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)),y=Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100));scene.style.setProperty('--x',x.toFixed(1)+'%');scene.style.setProperty('--y',y.toFixed(1)+'%');scene.querySelector('output').value='x: '+x.toFixed(0)+'% · y: '+y.toFixed(0)+'%'})`,
    check:
      'Actual pointer changes CSS properties and both native dot position and radial gradient origin.',
  },
  OJObWEW: {
    html: `<section class="scene"><div class="tools"><label>시작색 <input id="from" type="color" value="#f72d45"></label><label>끝색 <input id="to" type="color" value="#326ce6"></label></div>${['srgb', 'oklch', 'lab', 'hsl'].map((space) => `<div class="gradient-line"><strong>${space}</strong><div data-space="${space}"></div></div>`).join('')}<p class="caption">같은 양끝 색도 색 공간에 따라 다른 경로로 보간됩니다.</p></section>`,
    css: `.scene{--from:#f72d45;--to:#326ce6}.gradient-line{display:grid;grid-template-columns:55px minmax(0,1fr);align-items:center;gap:14px;margin:18px 0}.gradient-line strong{font-size:13px}.gradient-line>div{height:55px;border-radius:10px}.gradient-line [data-space=srgb]{background:linear-gradient(in srgb,var(--from),var(--to))}.gradient-line [data-space=oklch]{background:linear-gradient(in oklch,var(--from),var(--to))}.gradient-line [data-space=lab]{background:linear-gradient(in lab,var(--from),var(--to))}.gradient-line [data-space=hsl]{background:linear-gradient(in hsl,var(--from),var(--to))}input[type=color]{width:50px;height:36px;vertical-align:middle;border:0;background:transparent}`,
    js: `document.querySelectorAll('input[type=color]').forEach(input=>input.addEventListener('input',()=>document.querySelector('.scene').style.setProperty('--'+input.id,input.value)))`,
    check: 'Native color input changes actual gradient swatches in four color spaces.',
  },
  emmjoZE: {
    html: `<section class="scene blob-scene"><svg viewBox="0 0 320 280" role="img" aria-label="새 코드로 그린 무작위 블롭"><path class="blob" fill="#a790c7" stroke="#665282" stroke-width="3"></path></svg><button class="regenerate">새 블롭 만들기</button><p class="caption">곡선에 포인터를 올려보세요. 설명의 무작위 블롭과 hover를 새 SVG로 재구성했습니다.</p></section>`,
    css: `.blob-scene{text-align:center}.blob-scene svg{display:block;width:min(350px,100%);margin:auto}.blob{transition:fill .2s;transform-origin:160px 140px}.blob:hover{fill:#dfad82}.regenerate{width:min(350px,100%)}`,
    js: `let seed=0;const shape=document.querySelector('.blob');function draw(extra=0){const points=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,r=85+Math.sin(i*2.7+seed+extra)*25;return [160+Math.cos(a)*r,140+Math.sin(a)*r]});let d='M '+points[0].join(' ');for(let i=1;i<=8;i++){const prev=points[i-1],next=points[i%8],mid=[(prev[0]+next[0])/2,(prev[1]+next[1])/2];d+=' Q '+prev.join(' ')+' '+mid.join(' ')}shape.setAttribute('d',d+' Z')}document.querySelector('.regenerate').addEventListener('click',()=>{seed+=1.3;draw()});shape.addEventListener('pointerenter',()=>draw(.8));shape.addEventListener('pointerleave',()=>draw());draw()`,
    check:
      'Trusted regenerate and hover alter the showcased SVG path using new deterministic shape code.',
  },
  PwpXwbY: {
    html: `<section class="scene"><div class="tools"><label>깎인 깊이 <input id="corner" type="range" min="0" max="45" value="20"></label></div><div class="corner-sample"><h2>작은 모서리의 차이</h2><p>BEVELED CORNERS</p><button>연습용 버튼</button></div><p class="caption">확인된 깎인 모서리를 새 clip-path로 표현하고 깊이 연습 입력을 추가했습니다. 원본 추가 동작은 확인하지 않았습니다.</p></section>`,
    css: `.corner-sample{--corner:20px;clip-path:polygon(var(--corner) 0,calc(100% - var(--corner)) 0,100% var(--corner),100% calc(100% - var(--corner)),calc(100% - var(--corner)) 100%,var(--corner) 100%,0 calc(100% - var(--corner)),0 var(--corner));background:#d6c5ee;padding:40px 25px;text-align:center;min-height:235px}.corner-sample h2{font-size:clamp(22px,4vw,35px);overflow-wrap:anywhere}.corner-sample button{background:#533a70;color:white;border:0}`,
    js: `document.querySelector('#corner').addEventListener('input',e=>document.querySelector('.corner-sample').style.setProperty('--corner',e.target.value+'px'))`,
    check:
      'New related corner-depth input changes the actual reconstructed static sample clip-path; not original animation.',
    originalStatic: true,
  },
  xbOOayg: {
    html: `<section class="scene"><h2>가져갈 준비물을 골라보세요</h2><div class="multi-options" role="group" aria-label="여러 준비물 선택">${['노트', '연필', '물병', '이어폰'].map((t, i) => `<button data-item="${i}" aria-pressed="false"><span>＋</span>${t}</button>`).join('')}</div><p class="chosen" aria-live="polite">선택한 준비물이 없습니다.</p></section>`,
    css: `.scene h2{font-size:22px}.multi-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:25px 0}.multi-options button{text-align:left;padding:20px;background:#f1f2f6;display:flex;gap:14px}.multi-options button[aria-pressed=true]{background:#c5e1d2;border-color:#458362}.chosen{min-height:55px;padding:15px;background:#f6f2e7;border-radius:10px}`,
    js: `document.querySelectorAll('[data-item]').forEach(b=>b.addEventListener('click',()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));b.querySelector('span').textContent=on?'✓':'＋';const values=[...document.querySelectorAll('[data-item][aria-pressed=true]')].map(el=>el.textContent.slice(1));document.querySelector('.chosen').textContent=values.length?'선택: '+values.join(', '):'선택한 준비물이 없습니다.'}))`,
    check:
      'Two native toggles stay selected simultaneously; deselect removes only the chosen item.',
  },
  azdgZRG: {
    html: `<section class="scene random-scene"><div class="random-shapes">${Array.from({ length: 15 }, (_, i) => `<div class="shape-cell"><div style="--i:${i + 1}" class="random-bar"></div></div>`).join('')}</div><fieldset><legend>색상 테마</legend><label><input type="radio" name="theme" value="auto" checked> Auto</label><label><input type="radio" name="theme" value="light"> Light</label><label><input type="radio" name="theme" value="dark"> Dark</label></fieldset><p class="caption">참고 이미지의 막대·모서리·테마와 삼각함수 기반 크기 분산을 새 CSS로 재구성했습니다.</p></section>`,
    css: `.random-scene{background:#101613;color:#f4f3eb;--border:#f3eee8;--shapealpha:35%}.random-shapes{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;align-items:end}.shape-cell{height:145px;display:flex;align-items:end}.random-bar{width:100%;height:calc(25px + (sin(var(--i)*13) + 1)*52px);border:2px solid var(--border);border-radius:calc(4px + (sin(var(--i)*7) + 1)*25px) calc(8px + (cos(var(--i)*5) + 1)*20px) 0 0;background:hsl(calc(var(--i)*83) 30% var(--shapealpha));box-shadow:0 0 14px hsl(calc(var(--i)*83) 45% 70% / .2)}fieldset{border:0;display:flex;flex-wrap:wrap;justify-content:center;gap:15px;font-size:13px;padding:20px 0 0}legend{font-size:0}.random-scene .caption{color:inherit;font-size:12px}.random-scene[data-theme=light]{background:#f4f6ef;color:#243529;--border:#455b49;--shapealpha:74%}.random-scene[data-theme=auto],.random-scene[data-theme=dark]{background:#101613}@media(max-width:450px){.shape-cell{height:110px}.random-shapes{gap:7px}.random-bar{height:calc(15px + (sin(var(--i)*13) + 1)*40px)}}`,
    js: `const scene=document.querySelector('.random-scene');document.querySelectorAll('[name=theme]').forEach(input=>input.addEventListener('change',()=>scene.dataset.theme=input.value))`,
    check:
      'Native theme radio changes the actual deterministic shape field from dark to light; static pattern not called original animation.',
    originalStatic: true,
  },
}

export async function authorLegacy74Controls(root) {
  const proposals = JSON.parse(
    await fs.readFile(
      path.join(
        root,
        '.wrangler/conversion-74-2026-12-10/controls/legacy-reconstruction-proposals.json',
      ),
      'utf8',
    ),
  ).items
  const plans = []
  for (const [id, def] of Object.entries(definitions)) {
    const source = proposals.find((x) => x.penId === id)
    if (!source || !source.references?.length) throw Error('MISSING_REFERENCE_BASIS_' + id)
    const directory = path.join(root, sourceRelative, source.slug)
    await fs.mkdir(directory, { recursive: true })
    const label = def.originalStatic ? '정적 재구성 예제' : '재구성 예제'
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${source.suggestedTitle}</title><link rel="stylesheet" href="main.css"></head><body><main><header><span class="badge">${label}</span><h1>${source.suggestedTitle}</h1><p>발견 문서의 설명을 바탕으로 새로 만든 독립 연습 예제입니다.</p></header>${def.html}<footer>원본 코드 미확보 · 원본 화면 비교 미확인<br>독립 제작: Kwak Motion Lab · MIT · <a href="${source.sourceCanonicalUrl}" target="_blank" rel="noreferrer noopener">원본 CodePen</a></footer></main><script src="main.js"></script></body></html>\n`
    const sources = [
        ['/index.html', html],
        ['/main.css', commonCss + '\n' + def.css + '\n'],
        [
          '/main.js',
          '/* global ' +
            ['document', 'window', 'AudioContext', 'setInterval', 'clearInterval']
              .filter((name) => new RegExp('\\b' + name + '\\b').test(def.js))
              .join(', ') +
            ' */\n' +
            def.js +
            '\n',
        ],
      ],
      files = []
    for (const [file, content] of sources) {
      const formatted = await format(content, {
        ...(await resolveConfig(path.join(directory, file))),
        parser: file.endsWith('.html') ? 'html' : file.endsWith('.css') ? 'css' : 'babel',
        endOfLine: 'lf',
      })
      const bytes = Buffer.from(formatted)
      await fs.writeFile(path.join(directory, file), bytes)
      files.push({ path: file, sha256: hash(bytes), bytes: bytes.length })
    }
    plans.push({
      slug: source.slug,
      penId: id,
      title: source.suggestedTitle,
      kind: 'authored',
      author: 'Kwak Motion Lab',
      sourceCodeCopied: false,
      sourceCanonicalUrl: source.sourceCanonicalUrl,
      referenceCreator: source.referenceCreator ?? '미확인 (기존 수집 표기: anon)',
      basis: source.basis,
      sourceMaterials: source.references.map((reference) => ({
        sourceUrl: reference.sourceUrl ?? reference.articleUrl,
        sourceSha256: reference.sha256 ?? reference.sourceSha256,
        ...(reference.observedPenUrl ? { observedPenUrl: reference.observedPenUrl } : {}),
        title: source.suggestedTitle,
        summary: source.basis,
        referenceOnly: true,
        serviceAssetReuse: false,
      })),
      label: '재구성 예제',
      referenceStatus: 'not-verified',
      notice:
        (def.originalStatic
          ? '정적 스타일을 새 코드로 재구성하고 관련 연습 입력을 추가했습니다. '
          : '발견 문서의 설명을 바탕으로 새 코드로 재제작했습니다. ') +
        '원본 코드는 확보하지 못했으며 원본 화면과의 동일성은 검증하지 않았습니다.',
      licenseCode: 'MIT',
      runtimeOrigins: [],
      ...(def.originalStatic
        ? {
            originalStatic: true,
            proofBasis: 'static-style-with-related-practice-input',
            sourceOnlyActivity: false,
          }
        : {}),
      semanticCheck: def.check,
      files,
      sourceSignature: hash(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
    })
  }
  await fs.mkdir(path.join(root, sourceRelative), { recursive: true })
  await fs.writeFile(
    path.join(root, sourceRelative, 'PLAN.json'),
    JSON.stringify({ decision: 'D-080', items: plans }, null, 2) + '\n',
  )
  return plans
}

export async function prepareLegacy74Controls({ root, stage, plans }) {
  plans ??= JSON.parse(
    await fs.readFile(path.join(root, sourceRelative, 'PLAN.json'), 'utf8'),
  ).items
  const catalog = {}
  for (const plan of plans) {
    if (
      plan.kind !== 'authored' ||
      plan.sourceCodeCopied !== false ||
      plan.author !== 'Kwak Motion Lab' ||
      !/^pen-[a-z0-9-]+$/.test(plan.slug)
    )
      throw Error('INVALID_LEGACY_AUTHORED_PLAN')
    if (
      plan.files.length !== 3 ||
      new Set(plan.files.map((x) => x.path)).size !== 3 ||
      hash(JSON.stringify(plan.files.map(({ path, sha256 }) => ({ path, sha256 })))) !==
        plan.sourceSignature
    )
      throw Error('SOURCE_SIGNATURE_MISMATCH')
    const version = hash(JSON.stringify({ policy: 'opaque-legacy74-authored-v1', plan })).slice(
        0,
        20,
      ),
      prefix = `/runtime/${plan.slug}/${version}`,
      target = path.join(stage, prefix),
      outputs = []
    await fs.mkdir(target, { recursive: true })
    for (const file of plan.files) {
      if (!['/index.html', '/main.css', '/main.js'].includes(file.path))
        throw Error('INVALID_AUTHORED_FILE')
      let bytes = await fs.readFile(path.join(root, sourceRelative, plan.slug, file.path))
      if (hash(bytes) !== file.sha256 || bytes.length !== file.bytes)
        throw Error('AUTHORED_SOURCE_CHANGED')
      if (file.path === '/index.html')
        bytes = Buffer.from(
          bytes.toString().replace('<head>', `<head><base href="${prefix}/index.html">`),
        )
      await fs.writeFile(path.join(target, file.path), bytes)
      outputs.push({ path: file.path, sha256: hash(bytes), bytes: bytes.length })
    }
    const license =
      `MIT License\n\nCopyright (c) 2026 Kwak Motion Lab\n\nIndependent reconstruction. No original source code or reference image is copied into this package.\nReference: ${plan.sourceCanonicalUrl}\nReference creator: ${plan.referenceCreator}\n\n` +
      fullLicense
    const metadata =
      JSON.stringify(
        {
          decision: 'D-080',
          kind: 'authored',
          referenceStatus: 'not-verified',
          sourceCanonicalUrl: plan.sourceCanonicalUrl,
          sourceSignature: plan.sourceSignature,
          author: plan.author,
          basis: plan.basis,
          sourceCodeCopied: false,
          plan,
        },
        null,
        2,
      ) + '\n'
    for (const [file, data] of [
      ['/LICENSE.txt', license],
      ['/RECONSTRUCTION.json', metadata],
    ]) {
      await fs.writeFile(path.join(target, file), data)
      outputs.push({ path: file, sha256: hash(data), bytes: Buffer.byteLength(data) })
    }
    catalog[plan.slug] = {
      entryDocument: 'index',
      reconstruction: plan,
      version,
      canonicalUrl: plan.sourceCanonicalUrl,
      origins: [],
      files: outputs.map((x) => x.path),
      hashes: outputs,
      title: plan.title,
      referenceUnavailable: 'RECONSTRUCTED_NOT_ORIGINAL_COMPARISON',
      provenance: {
        reconstruction: plan,
        inputs: plan.files,
        author: plan.author,
        sourceCodeCopied: false,
      },
    }
  }
  return catalog
}

// Companion proofs are merged in memory. Existing frozen proof files remain unchanged.
export async function mergeLegacy74FeatureProofs(base, root) {
  const additional = JSON.parse(
    await fs.readFile(
      path.join(root, '../../docs/evidence/SELF_HOSTED_LEGACY74_CONTROLS_BEHAVIOR_2026-12-10.json'),
      'utf8',
    ),
  )
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRelative, 'PLAN.json'), 'utf8'),
  ).items
  if (!base.complete || !additional.complete || additional.items.length !== plans.length * 4)
    throw Error('INCOMPLETE_LEGACY74_FEATURE_PROOF')
  const oldSlugs = new Set(base.items.map((row) => row.slug)),
    newSlugs = new Set(plans.map((plan) => plan.slug))
  if (additional.items.some((row) => oldSlugs.has(row.slug) || !newSlugs.has(row.slug)))
    throw Error('LEGACY74_FEATURE_SLUG_COLLISION')
  return { ...base, items: [...base.items, ...additional.items] }
}

async function semantic(page, frame, id) {
  const read = (selector, property) =>
    frame.locator(selector).evaluate((el, p) => getComputedStyle(el)[p], property)
  if (id === 'AmEYvZ') {
    await frame.locator('[data-cursor="crosshair"]').hover()
    expect(await read('[data-cursor="crosshair"]', 'cursor')).toBe('crosshair')
    return { cursor: 'crosshair' }
  }
  if (id === 'bNVEEez') {
    const before = await read('.type-sample', 'fontSize'),
      spacing = await read('.type-sample', 'letterSpacing')
    await frame.locator('input').focus()
    await page.keyboard.press('End')
    expect(await read('.type-sample', 'fontSize')).not.toBe(before)
    expect(await read('.type-sample', 'letterSpacing')).not.toBe(spacing)
    return {
      fontSize: await read('.type-sample', 'fontSize'),
      letterSpacing: await read('.type-sample', 'letterSpacing'),
    }
  }
  if (['QwErrOg', 'XJpKqXm'].includes(id)) {
    const box = await frame.locator('.scene').boundingBox()
    await page.mouse.move(box.x + 30, box.y + 45)
    const before = await frame.locator('.scene').getAttribute('style'),
      shadowBefore = id === 'QwErrOg' ? await read('.sun-box', 'boxShadow') : null
    await page.mouse.move(box.x + box.width - 35, box.y + box.height * 0.7)
    const after = await frame.locator('.scene').getAttribute('style')
    if (id === 'QwErrOg') {
      const light = await frame.locator('.scene').getAttribute('data-light'),
        shadow = await read('.sun-box', 'boxShadow')
      expect(light).toBeTruthy()
      expect(shadow).not.toBe(shadowBefore)
      return { light, boxShadow: shadow }
    }
    expect(after).not.toBe(before)
    return { css: after, dotLeft: await read('.pointer-dot', 'left') }
  }
  if (['emzVbPa', 'KwMRQbL'].includes(id)) {
    const selector = id === 'emzVbPa' ? '.distance-box' : '.direction-box',
      before = await read(selector, 'boxShadow')
    await frame.locator('.scroll-stage').hover()
    await page.mouse.wheel(0, 250)
    await page.waitForTimeout(180)
    const scrollTop = await frame.locator('.scroll-stage').evaluate((el) => el.scrollTop)
    expect(scrollTop).toBeGreaterThan(150)
    const after = await read(selector, 'boxShadow')
    expect(after).not.toBe(before)
    if (id === 'KwMRQbL')
      expect(Number(await frame.locator(selector).getAttribute('data-shadow-y'))).toBeLessThan(0)
    return { before, after, scrollTop }
  }
  if (id === 'dPGJZeO') {
    await frame.locator('.favorite').click()
    await expect(frame.locator('.favorite')).toHaveAttribute('aria-pressed', 'true')
    await expect(frame.locator('.row-detail')).toBeHidden()
    await frame.locator('.cart').click()
    await expect(frame.locator('.favorite')).toHaveAttribute('aria-pressed', 'true')
    await expect(frame.locator('.status')).toContainText('장바구니')
    return { favoriteIndependent: true, cartIndependent: true, detailsHidden: true }
  }
  if (id === 'ogjOjyd') {
    const before = await read('.slide-shape', 'transform')
    await frame.locator('.next').click()
    await page.waitForTimeout(420)
    await expect(frame.locator('.transition-panel')).toHaveAttribute('data-step', '1')
    expect(await read('.slide-shape', 'transform')).not.toBe(before)
    return {
      transform: await read('.slide-shape', 'transform'),
      overflow: await read('.transition-panel', 'overflow'),
    }
  }
  if (id === 'ZYbgBxx') {
    await frame.locator('.focus-list button').first().focus()
    await page.keyboard.press('Tab')
    await page.waitForTimeout(250)
    await expect(frame.locator('.focus-list button').nth(1)).toBeFocused()
    await expect(frame.locator('.focus-ring')).toHaveAttribute('data-target', '작업 모음')
    return { focusTarget: '작업 모음', ringTop: await read('.focus-ring', 'top') }
  }
  if (id === 'PwGPJOB') {
    await frame.locator('.target.blue').click()
    await expect(frame.locator('select')).toHaveValue('blue')
    await expect(frame.locator('.target.blue')).toHaveAttribute('aria-pressed', 'true')
    await expect(frame.locator('.target.red')).toHaveAttribute('aria-pressed', 'false')
    return { selected: 'blue', singleTarget: true }
  }
  if (id === 'RNKgMEe') {
    await frame.locator('.play').click()
    await page.waitForTimeout(330)
    await expect(frame.locator('.scene')).toHaveAttribute('data-audio-state', 'running')
    const tick = Number(await frame.locator('.scene').getAttribute('data-tick'))
    expect(tick).toBeGreaterThan(1)
    await frame.locator('.play').click()
    const stopped = await frame.locator('.scene').getAttribute('data-tick')
    await page.waitForTimeout(300)
    expect(await frame.locator('.scene').getAttribute('data-tick')).toBe(stopped)
    await frame.locator('.play').click()
    await expect(frame.locator('.scene')).toHaveAttribute('data-playing', 'true')
    return { audioContext: 'running', tick, stopped: true }
  }
  if (id === 'OJObWEW') {
    const before = await read('[data-space=oklch]', 'backgroundImage')
    await frame.locator('#from').fill('#19c872')
    const after = await read('[data-space=oklch]', 'backgroundImage')
    expect(after).not.toBe(before)
    expect(after).not.toBe('none')
    return { from: '#19c872', gradient: after }
  }
  if (id === 'emmjoZE') {
    const before = await frame.locator('.blob').getAttribute('d')
    await frame.locator('.regenerate').click()
    const regenerated = await frame.locator('.blob').getAttribute('d')
    expect(regenerated).not.toBe(before)
    await frame.locator('.blob').hover()
    const hovered = await frame.locator('.blob').getAttribute('d')
    expect(hovered).not.toBe(regenerated)
    return { regeneratedPath: hash(regenerated), hoverPath: hash(hovered) }
  }
  if (id === 'PwpXwbY') {
    const before = await read('.corner-sample', 'clipPath')
    await frame.locator('input').focus()
    await page.keyboard.press('End')
    const after = await read('.corner-sample', 'clipPath')
    expect(after).not.toBe(before)
    return { originalStatic: true, newRelatedInput: true, clipPath: after }
  }
  if (id === 'xbOOayg') {
    await frame.locator('[data-item="0"]').click()
    await frame.locator('[data-item="2"]').click()
    await expect(frame.locator('[aria-pressed=true]')).toHaveCount(2)
    await frame.locator('[data-item="0"]').click()
    await expect(frame.locator('[data-item="2"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(frame.locator('[data-item="0"]')).toHaveAttribute('aria-pressed', 'false')
    return { multipleSelection: true, independentDeselect: true }
  }
  if (id === 'azdgZRG') {
    const before = await read('.random-scene', 'backgroundColor')
    await frame.locator('[value=light]').check()
    const after = await read('.random-scene', 'backgroundColor')
    expect(after).not.toBe(before)
    await expect(frame.locator('.random-bar')).toHaveCount(15)
    return { originalStatic: true, theme: 'light', background: after, shapeCount: 15 }
  }
  throw Error('SEMANTIC_CHECK_MISSING')
}

export async function verifyLegacy74Controls({ root, stage, catalog, port = 5177 }) {
  const origin = `http://127.0.0.1:${port}`,
    report = {
      checkedAt: new Date().toISOString(),
      complete: false,
      networkPolicy: {
        allowedOrigin: origin,
        allowedMethods: ['GET', 'HEAD'],
        allOtherNetworkBlocked: true,
      },
      items: [],
      artifactContracts: [],
    }
  // Re-read the authored plan and all source bytes, not a copy of staged metadata.
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRelative, 'PLAN.json'), 'utf8'),
  ).items
  report.metadataContracts = await auditOfflineControlsMetadata(stage, catalog, plans)
  for (const [slug, item] of Object.entries(catalog)) {
    const plan = plans.find((x) => x.slug === slug)
    expect(plan.sourceSignature).toBe(item.reconstruction.sourceSignature)
    for (const f of plan.files) {
      const bytes = await fs.readFile(path.join(root, sourceRelative, slug, f.path))
      expect(hash(bytes)).toBe(f.sha256)
      expect(bytes.length).toBe(f.bytes)
    }
    for (const f of item.hashes) {
      const bytes = await fs.readFile(path.join(stage, 'runtime', slug, item.version, f.path))
      expect(hash(bytes)).toBe(f.sha256)
      expect(bytes.length).toBe(f.bytes)
    }
    report.artifactContracts.push({
      slug,
      version: item.version,
      sourceSignature: plan.sourceSignature,
      artifactSha256: hash(JSON.stringify(item.hashes)),
      passed: true,
    })
  }
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, origin)
      if (url.pathname.startsWith('/host/')) {
        const slug = url.pathname.slice(6),
          item = catalog[slug]
        if (!item) {
          res.writeHead(404)
          res.end()
          return
        }
        res.setHeader('content-type', 'text/html')
        res.end(
          `<html><body style="margin:0"><iframe title="독립 재구성 검증" sandbox="allow-scripts" style="border:0;width:100%;height:100vh;display:block" src="/runtime/${slug}/${item.version}/index.html"></iframe></body></html>`,
        )
        return
      }
      const parts = url.pathname.split('/'),
        slug = parts[2],
        version = parts[3],
        item = catalog[slug],
        file = '/' + parts.slice(4).join('/')
      if (!item || version !== item.version || !item.files.includes(file)) {
        res.writeHead(404)
        res.end()
        return
      }
      const bytes = await fs.readFile(path.join(stage, url.pathname))
      res.setHeader(
        'content-type',
        file.endsWith('.css')
          ? 'text/css'
          : file.endsWith('.js')
            ? 'text/javascript'
            : file.endsWith('.html')
              ? 'text/html'
              : 'text/plain',
      )
      res.setHeader(
        'content-security-policy',
        internalPreviewPolicy(`${origin}/runtime/${slug}/${version}/`, []),
      )
      res.setHeader('access-control-allow-origin', '*')
      res.end(bytes)
    } catch {
      res.writeHead(500)
      res.end()
    }
  })
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve))
  const browser = await chromium.launch({ headless: true })
  try {
    for (const [slug, item] of Object.entries(catalog))
      for (const [width, height] of [
        [1280, 800],
        [390, 844],
      ])
        for (const run of [1, 2]) {
          const errors = [],
            blockedRequests = [],
            context = await browser.newContext({ viewport: { width, height } }),
            page = await context.newPage()
          page.on('pageerror', (e) => errors.push(e.message))
          page.on('console', (m) => {
            if (m.type() === 'error') errors.push(m.text())
          })
          await page.route('**/*', (route) => {
            const req = route.request(),
              url = new URL(req.url())
            if (url.origin === origin && ['GET', 'HEAD'].includes(req.method()))
              return route.continue()
            blockedRequests.push({ url: req.url(), method: req.method() })
            return route.abort()
          })
          const row = {
            slug,
            version: item.version,
            sourceSignature: item.reconstruction.sourceSignature,
            artifactSha256: hash(JSON.stringify(item.hashes)),
            width,
            height,
            run,
            sandbox: 'allow-scripts',
            check: definitions[item.reconstruction.penId].check,
            errors,
            blockedRequests,
            passed: false,
          }
          try {
            await page.goto(origin + '/host/' + slug)
            const frame = page.frameLocator('iframe')
            await expect(frame.locator('h1')).toBeVisible()
            await page.waitForTimeout(120)
            const first = await page.locator('iframe').screenshot(),
              evidence = path.join(stage, 'evidence')
            await fs.mkdir(evidence, { recursive: true })
            row.firstCaptureSha256 = hash(first)
            await fs.writeFile(path.join(evidence, `${slug}-${width}-${run}-first.png`), first)
            row.observation = await semantic(page, frame, item.reconstruction.penId)
            await page.waitForTimeout(220)
            const after = await page.locator('iframe').screenshot()
            row.afterCaptureSha256 = hash(after)
            await fs.writeFile(path.join(evidence, `${slug}-${width}-${run}-after.png`), after)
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
            if (item.reconstruction.originalStatic) {
              row.originalStatic = true
              row.proofBasis = item.reconstruction.proofBasis
              row.sourceOnlyActivity = false
            }
            row.passed = true
          } catch (e) {
            row.failure = e.message
          }
          report.items.push(row)
          await context.close()
          await fs.writeFile(
            path.join(stage, 'BEHAVIOR.json'),
            JSON.stringify(report, null, 2) + '\n',
          )
        }
    report.complete =
      report.items.every((x) => x.passed) && report.items.length === Object.keys(catalog).length * 4
    await fs.writeFile(path.join(stage, 'BEHAVIOR.json'), JSON.stringify(report, null, 2) + '\n')
    return report
  } finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve('apps/lab'),
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/controls/stage')
  if (process.argv.includes('author')) await authorLegacy74Controls(root)
  const catalog = await prepareLegacy74Controls({ root, stage })
  await fs.writeFile(path.join(stage, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
  if (process.argv.includes('verify')) {
    const r = await verifyLegacy74Controls({ root, stage, catalog })
    console.log(
      JSON.stringify({
        complete: r.complete,
        passed: r.items.filter((x) => x.passed).length,
        total: r.items.length,
        failures: r.items
          .filter((x) => !x.passed)
          .map((x) => ({ slug: x.slug, width: x.width, run: x.run, failure: x.failure })),
      }),
    )
    if (!r.complete) process.exitCode = 1
  }
}
