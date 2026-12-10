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
const proofName = 'SELF_HOSTED_LEGACY74_CONTROLS_THIRD_BEHAVIOR_2026-12-10.json'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const shellCss = `*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Arial,'Malgun Gothic',sans-serif}body{padding:clamp(16px,4vw,36px);background:#eff3f7;color:#25384b}main{max-width:870px;margin:auto}header{margin-bottom:22px}header small{color:#6253aa;font-size:11px}h1{font-size:clamp(24px,4vw,36px);line-height:1.3;margin:9px 0;word-break:keep-all;overflow-wrap:anywhere}header p{font-size:13px;color:#5c7182;line-height:1.6;margin:6px 0}.scene{position:relative;padding:clamp(16px,4vw,28px);border:1px solid #d4dde6;border-radius:18px;background:white;overflow:hidden}p{line-height:1.7}button,input,textarea,select{font:inherit}button{cursor:pointer;border:1px solid #b3c2d2;border-radius:9px;padding:10px 14px;background:white;color:#263b50}button:hover{background:#e7edf7}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #e7a758;outline-offset:3px}.caption{font-size:12px;color:#5c7182}footer{font-size:12px;line-height:1.7;color:#687b8c;margin-top:22px}footer a{color:#5c4e99}svg{display:block;max-width:100%}`

const specs = {
  clock: {
    slug: 'pen-01m9csbbd77qhev6yj8bcz23wb',
    title: '기하학 그라데이션으로 읽는 시계',
    section: 'text',
    timedOnly: true,
    basis:
      '확보된 React JS는 실제 시/분/초 여섯 자리를 1초마다 갱신하고 CSS가 각 숫자를 원·삼각형·사각형의 gradient 조합으로 표시합니다. 새 SVG 도형과 실제 시각 갱신으로 재제작하며 React/clsx 또는 원문 CSS를 복사하지 않습니다.',
    html: `<section class="scene clock-scene"><div class="clock" role="img" aria-label="시계 준비 중">${[0, 1, 2].map((group) => `<div class="clock-group">${[0, 1].map((index) => `<svg class="glyph" data-index="${group * 2 + index}" viewBox="0 0 70 115" aria-hidden="true"><defs><linearGradient id="clock-gradient-${group * 2 + index}"><stop offset="0" stop-color="#5c4c9e" stop-opacity="0.05"/><stop offset="1" stop-color="#344b78"/></linearGradient></defs><g class="shapes"></g></svg>`).join('')}</div>`).join('')}</div><p class="clock-readout" aria-live="polite">--:--:--</p><p class="caption">여섯 자리의 도형이 실제 시각에 맞춰 매초 바뀝니다. 원문에 없는 재생 버튼이나 가상 시각은 추가하지 않았습니다.</p></section>`,
    css: `.clock-scene{padding-block:40px}.clock{display:flex;gap:clamp(12px,3vw,38px);max-width:660px;margin:30px auto}.clock-group{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(6px,1.5vw,14px);min-width:0;flex:1}.glyph{width:100%;height:auto}.clock-readout{text-align:center;font-variant-numeric:tabular-nums;letter-spacing:.2em;color:#5e5b82;font-size:17px}.clock-scene .caption{text-align:center}`,
    js: String.raw`const glyphs=[...document.querySelectorAll('.glyph')],clock=document.querySelector('.clock'),readout=document.querySelector('.clock-readout'),ns='http://www.w3.org/2000/svg';const motifs={0:[['circle',{cx:35,cy:80,r:32}]],1:[['rect',{x:17,y:0,width:36,height:115}]],2:[['circle',{cx:35,cy:30,r:30}],['path',{d:'M0 58 70 115H0Z'}]],3:[['path',{d:'M0 0H70L0 60Z'}],['circle',{cx:35,cy:84,r:30}]],4:[['path',{d:'M70 0V60H0Z'}],['rect',{x:0,y:58,width:70,height:57}]],5:[['rect',{x:0,y:0,width:70,height:57}],['circle',{cx:35,cy:84,r:30}]],6:[['path',{d:'M0 0 70 60H0Z'}],['circle',{cx:35,cy:84,r:30}]],7:[['path',{d:'M0 0H70L0 115Z'}]],8:[['circle',{cx:35,cy:28,r:27}],['circle',{cx:35,cy:84,r:30}]],9:[['circle',{cx:35,cy:30,r:30}],['path',{d:'M0 58H70L0 115Z'}]]};let renderedAt=0,digits='';function draw(){const now=new Date(),next=[now.getHours(),now.getMinutes(),now.getSeconds()].map(n=>String(n).padStart(2,'0')).join('');renderedAt=now.getTime();if(next===digits)return;digits=next;glyphs.forEach((svg,index)=>{if(svg.dataset.value===digits[index])return;svg.dataset.value=digits[index];const group=svg.querySelector('.shapes');group.replaceChildren();for(const[tag,attributes]of motifs[digits[index]]){const shape=document.createElementNS(ns,tag);for(const[key,value]of Object.entries(attributes))shape.setAttribute(key,String(value));shape.setAttribute('fill','url(#clock-gradient-'+index+')');group.append(shape)}});const label=digits.match(/../g).join(':');clock.dataset.time=digits;clock.setAttribute('aria-label',label);readout.textContent=label}draw();const timer=setInterval(draw,1000);window.addEventListener('pagehide',()=>clearInterval(timer));Object.defineProperty(window,'__legacy74Clock',{value:()=>Object.freeze({digits,renderedAt,values:Object.freeze(glyphs.map(svg=>svg.dataset.value))}),writable:false,configurable:false});`,
    check:
      'timed-only, no original input: real HH/MM/SS updates change actual six geometric SVG glyphs and the clock-only PNG.',
  },
  todo: {
    slug: 'pen-01m9csqwa0a1kz5xtzxtrvvzzq',
    title: '완료 목록으로 움직이는 할 일 카드',
    section: 'dashboard',
    basis:
      'Svelte 컴파일 JS에서 Enter 추가, 완료/미완료 두 목록 사이 이동, 삭제, crossfade/scale 전환을 확인했습니다. 새 샘플과 DOM/FLIP 전환으로 이 동작을 재제작하며 Svelte 런타임 복구로 표시하지 않습니다.',
    html: `<section class="scene"><form class="task-form"><label for="new-task">새 할 일</label><div><input id="new-task" maxlength="80" placeholder="할 일을 적고 Enter를 눌러보세요"><button type="button">추가</button></div></form><div class="board"><section class="column"><h2>해야 할 일</h2><div id="pending" class="task-list"></div><p class="empty" data-empty="pending" hidden>해야 할 일을 모두 마쳤어요.</p></section><section class="column done-column"><h2>완료한 일</h2><div id="done" class="task-list"></div><p class="empty" data-empty="done" hidden>체크한 카드가 이곳으로 이동합니다.</p></section></div><p class="caption">체크 상태를 바꾸면 같은 카드가 위치와 투명도를 바꾸며 다른 목록으로 이동합니다.</p></section>`,
    css: `.task-form label{display:block;margin-bottom:9px;font-size:13px;font-weight:bold}.task-form>div{display:flex;gap:9px}.task-form input{min-width:0;flex:1;border:1px solid #b7c5d2;border-radius:9px;padding:11px;font-size:13px}.task-form button{font-size:13px}.board{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:26px}.column{background:#eef0f7;border-radius:13px;padding:15px;min-height:240px}.done-column{background:#e7f1eb}.column h2{font-size:16px;margin:0 0 15px}.task-list{display:flex;flex-direction:column;gap:11px}.task{display:flex;align-items:center;gap:8px;padding:12px;background:white;border:1px solid #d7dfe7;border-radius:10px;min-width:0;box-shadow:0 4px 10px #26394d08}.task label{display:flex;align-items:center;gap:9px;min-width:0;flex:1;font-size:13px;line-height:1.5}.task input{flex:none;accent-color:#6756a5}.task span{overflow-wrap:anywhere}.task .delete{padding:3px 6px;font-size:17px;border:0;background:transparent;color:#7b8794}.done-column .task span{text-decoration:line-through;color:#74847b}.empty{font-size:12px;line-height:1.7;color:#6f7d86;margin:20px 0}@media(max-width:550px){.board{grid-template-columns:1fr}.column{min-height:130px}}`,
    js: String.raw`let tasks=[{id:1,text:'썸네일 구도 스케치',done:false},{id:2,text:'움직임 타이밍 정리',done:false},{id:3,text:'색상 팔레트 고르기',done:true}],nextId=4;const nodes=new Map(),pending=document.querySelector('#pending'),done=document.querySelector('#done'),form=document.querySelector('form'),input=document.querySelector('#new-task');function positions(){return new Map([...nodes].map(([id,node])=>[id,node.getBoundingClientRect()]))}function arrange(before,movingId){for(const task of tasks)(task.done?done:pending).append(nodes.get(task.id));for(const name of ['pending','done'])document.querySelector('[data-empty='+name+']').hidden=tasks.some(task=>(task.done?'done':'pending')===name);if(!before)return;for(const task of tasks){const node=nodes.get(task.id),previous=before.get(task.id),current=node.getBoundingClientRect();if(previous){const x=previous.x-current.x,y=previous.y-current.y;if(Math.abs(x)+Math.abs(y)>1)node.animate([{transform:'translate('+x+'px,'+y+'px)',opacity:task.id===movingId ? 0.35 : 1},{transform:'translate(0,0)',opacity:1}],{duration:620,easing:'cubic-bezier(.2,.7,.3,1)'})}else node.animate([{opacity:0,transform:'scale(.85)'},{opacity:1,transform:'scale(1)'}],{duration:250})}}function build(task){const node=document.createElement('article');node.className='task';node.dataset.taskId=String(task.id);const label=document.createElement('label'),checkbox=document.createElement('input'),text=document.createElement('span'),remove=document.createElement('button');checkbox.type='checkbox';checkbox.checked=task.done;text.textContent=task.text;remove.type='button';remove.className='delete';remove.textContent='×';remove.setAttribute('aria-label',task.text+' 삭제');label.append(checkbox,text);node.append(label,remove);checkbox.addEventListener('change',()=>{const before=positions();task.done=checkbox.checked;arrange(before,task.id)});remove.addEventListener('click',async()=>{remove.disabled=true;await node.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.8)'}],{duration:180}).finished.catch(()=>{});const before=positions();tasks=tasks.filter(item=>item.id!==task.id);nodes.delete(task.id);node.remove();arrange(before)});nodes.set(task.id,node)}for(const task of tasks)build(task);arrange();function addTask(){const text=input.value.trim();if(!text)return;const before=positions(),task={id:nextId++,text,done:false};tasks.unshift(task);build(task);arrange(before);input.value='';input.focus()}form.addEventListener('submit',event=>event.preventDefault());form.querySelector('button').addEventListener('click',addTask);input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();addTask()}});`,
    check:
      'Actual Enter adds a card; checkbox moves the same card both ways with real WAAPI position/opacity frames; delete removes its task.',
  },
  fizz: {
    slug: 'pen-01m9csb86fk065tqj3zv1sscm5',
    title: '숫자에 숨어 있는 할로윈 패턴',
    section: 'text',
    basis:
      '원문 HTML/CSS에 1..100 숫자, 3/5/15배수 Boo/Scary/BooScary 규칙과 hover 확대·이모지 공개·나머지 축소·hover 항목의 부유 정지가 존재합니다. 사진·외부 폰트·원문 CSS 없이 새 배치와 CSS로 제작합니다. 원본 Jest 결과 페이지는 확보되지 않아 재구성하지 않습니다.',
    html: `<section class="scene fizz-scene"><p class="rules">3의 배수는 <strong>Boo</strong> · 5의 배수는 <strong>Scary</strong> · 둘 다이면 <strong>BooScary</strong></p><div class="fizz-field" aria-label="1부터100까지의 숫자">${Array.from(
      { length: 100 },
      (_, i) => {
        const n = i + 1,
          result = n % 15 === 0 ? 'BooScary' : n % 3 === 0 ? 'Boo' : n % 5 === 0 ? 'Scary' : '',
          icon = n % 15 === 0 ? '🧟' : n % 3 === 0 ? '👻' : n % 5 === 0 ? '🎃' : '🦇'
        return `<button class="token" data-number="${n}" type="button" aria-label="${n}${result ? ': ' + result : ''}" style="--x:${12 + ((i % 10) / 9) * 76}%;--y:${12 + (Math.floor(i / 10) / 9) * 76}%;--delay:${-i * 0.19}s"><span class="number">${n}</span><span class="details" aria-hidden="true"><span class="icon">${icon}</span><span class="result">${result}</span></span></button>`
      },
    ).join(
      '',
    )}</div><p class="caption">숫자에 포인터를 올리거나 Tab으로 이동해보세요. 원문 배경 사진과 Jest 결과 링크는 가져오지 않았습니다.</p></section>`,
    css: `.fizz-scene{background:#171326;color:#eee6fa}.rules{font-size:12px;line-height:1.8;margin-top:0}.rules strong{color:#f2c286}.fizz-field{position:relative;height:440px;background:radial-gradient(ellipse at 50% 80%,#38284a,transparent 70%);border-radius:12px;isolation:isolate}.token{position:absolute;left:var(--x);top:var(--y);width:22px;height:28px;padding:0;background:transparent;border:0;color:#e7dff8;border-radius:5px;transform:translate(-50%,-50%);font-size:11px;animation:float 3.5s ease-in-out infinite alternate;animation-delay:var(--delay);transition:scale .25s,opacity .25s;scale:1;z-index:1}.token .details{position:absolute;left:50%;top:17px;transform:translateX(-50%);opacity:0;transition:opacity .15s;pointer-events:none;white-space:nowrap;display:flex;align-items:center;flex-direction:column;gap:1px}.token .icon{font-size:15px;line-height:1.2}.token .result{font-size:6px;color:#ffd99f}.token:is(:hover,:focus-visible){scale:2.2;z-index:5;background:#362341;animation-play-state:paused}.token:is(:hover,:focus-visible) .details{opacity:1}.fizz-field:has(.token:is(:hover,:focus-visible)) .token:not(:is(:hover,:focus-visible)){scale:.55;opacity:.35}.fizz-scene .caption{color:#c2b4ce}@keyframes float{from{translate:0 -4px}to{translate:0 4px}}`,
    js: `// All arithmetic results and 100 interactive numbers are authored in index.html.\n`,
    check:
      'Actual number hover reveals 3/5/15 results, enlarges and pauses that number, and reduces the other real numbers.',
  },
}

const initialMarkdown = [
  '# 작은 기록',
  '',
  '한 장면을 **천천히** 살펴보세요.',
  '',
  '[아래 메모로](#notes)',
].join(String.fromCharCode(10))
Object.assign(specs, {
  blob: {
    slug: 'pen-01m9css0f94c6m8tjnq6mm257d',
    title: '윤곽이 달라지는 두 장의 블롭 이미지',
    section: 'image',
    basis:
      '공식 Raw HTML에 두 img.blob가 있고 Random CSS Shapes 글이 해당 Pen을 blob hover 효과로 소개합니다. 사진·원문 CSS 없이 직접 그린 두 SVG 풍경과 새 곡선 마스크로 독립 재구성합니다. Sass 블롭 예제와 다른 두 이미지의 독립 hover를 검증합니다.',
    html: `<section class="scene"><div class="blob-grid">${[0, 1].map((index) => `<figure class="blob-card" tabindex="0" data-blob="${index}"><svg viewBox="0 0 280 280" role="img" aria-label="직접 그린 ${index ? '바다' : '숲'} 풍경"><defs><clipPath id="photo-blob-${index}" clipPathUnits="objectBoundingBox"><path class="mask"></path></clipPath></defs><g clip-path="url(#photo-blob-${index})">${index ? '<rect width="280" height="280" fill="#ebc5a0"/><circle cx="208" cy="67" r="31" fill="#fff0b6"/><path d="M0 137Q77 110 156 143T280 130V280H0Z" fill="#7f9bb0"/><path d="M0 204Q74 172 151 203T280 193V280H0Z" fill="#405f7c"/><path d="M18 232Q70 220 125 235M150 177Q201 160 257 177" stroke="#becfd4" stroke-width="4" fill="none"/>' : '<rect width="280" height="280" fill="#bfd8ce"/><circle cx="65" cy="65" r="29" fill="#f7dfa9"/><path d="M-10 210 102 57 223 213 281 139V280H0Z" fill="#709d86"/><path d="M0 238 145 113 280 228V280H0Z" fill="#3f7465"/><path d="M120 280Q60 224 155 215T218 151" stroke="#91c9c2" stroke-width="20" fill="none"/>'}</g></svg><figcaption>${index ? '바다의 이미지' : '숲의 이미지'}</figcaption></figure>`).join('')}</div><p class="caption">각 그림 위에 포인터를 올리거나 Tab으로 선택해보세요. 두 그림과 마스크는 모두 새 코드로 제작했습니다.</p></section>`,
    css: `.blob-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(12px,3vw,30px);max-width:700px;margin:15px auto}.blob-card{margin:0;min-width:0;border-radius:18px;outline-offset:-3px}.blob-card svg{width:100%;height:auto;transition:transform .25s}.blob-card:is(:hover,:focus) svg{transform:scale(1.035)}figcaption{text-align:center;font-size:12px;color:#60747c;margin-top:12px}`,
    js: String.raw`const cards=[...document.querySelectorAll('.blob-card')];function outline(index,active){const count=12,points=Array.from({length:count},(_,i)=>{const angle=i/count*Math.PI*2,radius=(active ? .36 : .40)+Math.sin(i*(active?2.7:1.8)+index*2.1)*(active ? .09 : .035);return[.5+Math.cos(angle)*radius,.5+Math.sin(angle)*radius]});let path='M '+points[0].join(' ');for(let i=0;i<count;i++){const a=points[(i-1+count)%count],b=points[i],c=points[(i+1)%count],d=points[(i+2)%count],first=[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6],second=[c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6];path+=' C '+first.join(' ')+' '+second.join(' ')+' '+c.join(' ')}return path+' Z'}cards.forEach((card,index)=>{const mask=card.querySelector('.mask');function draw(){const active=card.matches(':hover,:focus');mask.setAttribute('d',outline(index,active));card.dataset.active=String(active)}for(const event of ['pointerenter','pointerleave','focus','blur'])card.addEventListener(event,draw);draw()});`,
    check:
      'Each image hover/focus changes its own clipping path and clipped-art PNG; the other image remains independent and resets on leave.',
  },
  markdown: {
    slug: 'pen-01m9csrjp5xcg900bsgs9kc2yg',
    title: '제목·강조·링크를 렌더하는 문구',
    section: 'text',
    originalStatic: true,
    basis:
      '원문은 zero-md 안에 제목(#), 문단, 강조(**), 링크가 있는 정적 Markdown을 렌더합니다. 확인된 문법만 처리하는 독립 DOM 렌더러와 직접 관련된 새 문구 연습 입력을 추가합니다. zero-md 전체 문법이나 라이브러리 복구를 주장하지 않습니다.',
    html: `<section class="scene"><div class="markdown-layout"><label class="markdown-editor" for="markdown-source"><span>새로 추가한 문구 연습</span><textarea id="markdown-source" spellcheck="false">${initialMarkdown}</textarea></label><article class="markdown-preview" aria-label="렌더한 문구"></article></div><p id="notes" class="caption">확인된 제목·문단·강조·링크 문법을 렌더합니다. 새 입력은 연습을 위해 추가했으며 HTML 코드는 실행하지 않고 텍스트로 표시합니다.</p></section>`,
    css: `.markdown-layout{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.markdown-editor{display:flex;flex-direction:column;gap:10px;font-size:12px;color:#5d6e7b}.markdown-editor textarea{width:100%;height:260px;resize:vertical;border:1px solid #bfc9d6;border-radius:11px;padding:15px;background:#f2f4f8;color:#2e4055;font:13px/1.8 Consolas,monospace;min-height:170px;overflow-wrap:anywhere}.markdown-preview{padding:20px;border:1px solid #d9dfec;border-radius:11px;background:#faf9fd;min-height:290px;overflow-wrap:anywhere}.markdown-preview h1{font-size:27px;line-height:1.4;margin:0 0 20px}.markdown-preview h2,.markdown-preview h3{font-size:21px}.markdown-preview p{font-size:14px;line-height:1.9}.markdown-preview strong{background:#e6dafa;color:#584580;padding:1px 3px}.markdown-preview a{color:#5d4aa0;text-decoration-thickness:2px;text-underline-offset:3px}@media(max-width:600px){.markdown-layout{grid-template-columns:1fr}.markdown-editor textarea{height:180px}.markdown-preview{min-height:210px}}`,
    js: String.raw`const source=document.querySelector('textarea'),preview=document.querySelector('.markdown-preview');function safeLink(value){if(value.startsWith('#')&&value.length>1&&value.length<=81&&[...value.slice(1)].every(char=>'abcdefghijklmnopqrstuvwxyz0123456789_-'.includes(char.toLowerCase())))return value;try{const parsed=new URL(value);if(['http:','https:'].includes(parsed.protocol)&&!parsed.username&&!parsed.password&&![...value].some(char=>char.charCodeAt(0)<=32))return parsed.href}catch{/* Invalid URLs remain plain text. */}return null}function inline(parent,value){let cursor=0,buffer='';const flush=()=>{if(buffer)parent.append(document.createTextNode(buffer));buffer=''};while(cursor<value.length){if(value.startsWith('**',cursor)){const end=value.indexOf('**',cursor+2);if(end>cursor+2){flush();const bold=document.createElement('strong');bold.textContent=value.slice(cursor+2,end);parent.append(bold);cursor=end+2;continue}}if(value[cursor]==='['){const labelEnd=value.indexOf('](',cursor+1),urlEnd=labelEnd<0?-1:value.indexOf(')',labelEnd+2);if(labelEnd>cursor+1&&urlEnd>labelEnd+2){const url=safeLink(value.slice(labelEnd+2,urlEnd));if(url){flush();const link=document.createElement('a');link.textContent=value.slice(cursor+1,labelEnd);link.href=url;link.rel='noreferrer noopener';parent.append(link);cursor=urlEnd+1;continue}}}buffer+=value[cursor++]}flush()}function render(){preview.replaceChildren();let paragraph=[];const flush=()=>{if(paragraph.length){const element=document.createElement('p');inline(element,paragraph.join(' '));preview.append(element);paragraph=[]}};for(const line of source.value.replaceAll(String.fromCharCode(13),'').split(String.fromCharCode(10))){if(!line.trim()){flush();continue}let level=0;while(line[level]==='#')level++;if(level>=1&&level<=3&&line[level]===' '){flush();const heading=document.createElement('h'+level);inline(heading,line.slice(level+1));preview.append(heading)}else paragraph.push(line)}flush()}source.addEventListener('input',render);render();`,
    check:
      'New related text input changes actual heading/strong/link DOM; unsupported HTML remains text and javascript URLs never become links.',
  },
})

export async function authorLegacy74ControlsV3(root) {
  const base = path.join(root, '.wrangler/conversion-74-2026-12-10'),
    inventory = JSON.parse(await fs.readFile(path.join(base, 'inventory.json'), 'utf8')).items,
    cache = []
  for (const file of await fs.readdir(path.join(base, 'cache'))) {
    if (file.endsWith('.json'))
      cache.push({ file, ...JSON.parse(await fs.readFile(path.join(base, 'cache', file), 'utf8')) })
  }
  const plans = []
  for (const [key, spec] of Object.entries(specs)) {
    const item = inventory.find((row) => row.slug === spec.slug),
      references = []
    for (const meta of cache.filter(
      (meta) =>
        meta.status === 200 &&
        meta.url.includes(item.preview.penId) &&
        /(html|css|javascript)/.test(meta.contentType),
    )) {
      const bytes = await fs.readFile(path.join(base, 'cache', meta.file.replace('.json', '.bin')))
      references.push({
        sourceUrl: meta.url,
        sourceSha256: hash(bytes),
        observedPenUrl: item.source.canonicalUrl,
        title: spec.title,
        summary: spec.basis,
        referenceOnly: true,
        serviceAssetReuse: false,
      })
    }
    if (!references.some((reference) => reference.sourceUrl.endsWith('/index.html')))
      throw Error('SOURCE_HTML_REFERENCE_REQUIRED')
    if (key === 'blob') {
      const bytes = await fs.readFile(path.join(base, 'controls/random-css-shapes.html'))
      references.push({
        sourceUrl: 'https://css-tricks.com/random-css-shapes/',
        sourceSha256: hash(bytes),
        observedPenUrl: item.source.canonicalUrl,
        title: '두 이미지 blob hover 설명',
        summary: '확보된 글이 해당 두 이미지 Pen을 CSS blob hover 효과로 소개합니다.',
        referenceOnly: true,
        serviceAssetReuse: false,
      })
    }
    const directory = path.join(root, sourceRoot, spec.slug)
    await fs.mkdir(directory, { recursive: true })
    const label = spec.originalStatic ? '정적 재구성 예제 · 문구 입력 추가' : '재구성 예제'
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${spec.title}</title><link rel="stylesheet" href="main.css"></head><body><main><header><small>${label}</small><h1>${spec.title}</h1><p>확인한 핵심 동작을 새 코드와 샘플로 재제작했습니다.</p></header>${spec.html}<footer>독립 제작: Kwak Motion Lab · MIT<br>원본 화면과의 동일성은 확인하지 않았습니다. 원본 코드와 외부 이미지는 복사하지 않았습니다.<br><a href="${item.source.canonicalUrl}" target="_blank" rel="noreferrer noopener">원본 CodePen</a></footer></main><script src="main.js"></script></body></html>`
    const globals = ['document', 'window', 'setInterval', 'clearInterval', 'URL'].filter((name) =>
        spec.js.includes(name),
      ),
      files = []
    for (const [file, content, parser] of [
      ['/index.html', html, 'html'],
      ['/main.css', shellCss + String.fromCharCode(10) + spec.css, 'css'],
      [
        '/main.js',
        (globals.length
          ? '/* global ' + globals.join(', ') + ' */' + String.fromCharCode(10)
          : '') + spec.js,
        'babel',
      ],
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
      referenceCreator:
        item.source.creatorName === 'anon'
          ? '미확인 (기존 수집 표기: anon)'
          : item.source.creatorName,
      licenseCode: 'MIT',
      label: '재구성 예제',
      referenceStatus: 'not-verified',
      notice:
        (spec.originalStatic
          ? '정적 문구 렌더링을 새 코드로 만들고 직접 관련된 연습 입력을 추가했습니다. '
          : '확인된 핵심 동작을 새 코드와 샘플로 재제작했습니다. ') +
        '원본 코드·외부 이미지는 복사하지 않았으며 원본 화면과의 동일성은 검증하지 않았습니다.',
      basis: spec.basis,
      sourceMaterials: references,
      runtimeOrigins: [],
      legacy74ControlsV3: { behaviorKey: key, suggestedSection: spec.section },
      ...(spec.originalStatic
        ? {
            originalStatic: true,
            proofBasis: 'static-content-renderer-with-related-practice-input',
            sourceOnlyActivity: false,
          }
        : {}),
      ...(spec.timedOnly ? { timedOnly: true, originalInput: 'none' } : {}),
      semanticCheck: spec.check,
      files,
      sourceSignature: hash(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
    })
  }
  await fs.writeFile(
    path.join(root, sourceRoot, 'THIRD_PLAN.json'),
    JSON.stringify(
      {
        decision: 'D-080',
        items: plans,
        holds: [
          {
            slug: 'pen-01m9csrd3g53f5dee4ykqj31c3',
            reason: 'DYNAMIC_OPTIONS_CONTROLLER_NOT_CACHED',
            basis:
              'HTML에 옵션 삽입 위치만 있고 실제 옵션/선택 controller JS가 캐시에 없음. CSS 구형 배치만으로 전체 기능 완료를 주장하지 않음.',
          },
        ],
      },
      null,
      2,
    ) + String.fromCharCode(10),
  )
  return plans
}

export async function prepareLegacy74ControlsV3({ root, stage }) {
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRoot, 'THIRD_PLAN.json'), 'utf8'),
  ).items
  return prepareLegacy74Controls({ root, stage, plans })
}

export async function mergeLegacy74ThirdFeatureProofs(base, root) {
  const additional = JSON.parse(
      await fs.readFile(path.join(root, '../../docs/evidence', proofName), 'utf8'),
    ),
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'THIRD_PLAN.json'), 'utf8'),
    ).items,
    newSlugs = new Set(plans.map((plan) => plan.slug)),
    oldSlugs = new Set(base.items.map((row) => row.slug))
  if (
    !base.complete ||
    !additional.complete ||
    additional.items.length !== plans.length * 4 ||
    additional.items.some((row) => oldSlugs.has(row.slug) || !newSlugs.has(row.slug))
  )
    throw Error('INVALID_LEGACY74_THIRD_FEATURE_PROOF')
  return { ...base, items: [...base.items, ...additional.items] }
}

async function semantic(page, frame, key) {
  const style = (selector, property) =>
    frame.locator(selector).evaluate((el, p) => getComputedStyle(el)[p], property)
  if (key === 'clock') {
    const first = await frame.locator('.clock').getAttribute('data-time'),
      glyphBefore = await frame.locator('.clock').innerHTML(),
      imageBefore = await frame.locator('.clock').screenshot(),
      before = await frame.locator('.clock').evaluate(() => window.__legacy74Clock())
    await expect
      .poll(() => frame.locator('.clock').getAttribute('data-time'), { timeout: 4500 })
      .not.toBe(first)
    const after = await frame.locator('.clock').evaluate(() => window.__legacy74Clock()),
      glyphAfter = await frame.locator('.clock').innerHTML(),
      imageAfter = await frame.locator('.clock').screenshot()
    expect(after.renderedAt).toBeGreaterThan(before.renderedAt)
    expect(glyphAfter).not.toBe(glyphBefore)
    expect(hash(imageAfter)).not.toBe(hash(imageBefore))
    expect(after.values.join('')).toBe(after.digits)
    const correct = await frame.locator('.clock').evaluate(() => {
      const value = window.__legacy74Clock(),
        date = new Date(value.renderedAt)
      return (
        [date.getHours(), date.getMinutes(), date.getSeconds()]
          .map((number) => String(number).padStart(2, '0'))
          .join('') === value.digits
      )
    })
    expect(correct).toBe(true)
    return {
      timedOnly: true,
      originalInput: 'none',
      before,
      after,
      clockBeforeSha256: hash(imageBefore),
      clockAfterSha256: hash(imageAfter),
      realTimestampMatchesDigits: true,
    }
  }
  if (key === 'todo') {
    await frame.locator('#new-task').fill('새 움직임 스케치')
    await frame.locator('#new-task').press('Enter')
    await expect(frame.locator('[data-task-id="4"]')).toContainText('새 움직임 스케치')
    await page.waitForTimeout(700)
    const card = frame.locator('[data-task-id="1"]'),
      before = await card.boundingBox()
    await card.locator('input').check()
    await expect(frame.locator('#done [data-task-id="1"]')).toBeVisible()
    await expect
      .poll(() =>
        card.evaluate((el) =>
          el
            .getAnimations()
            .some((animation) => animation.playState === 'running' && animation.currentTime > 0),
        ),
      )
      .toBe(true)
    const animation = await card.evaluate((el) =>
      el.getAnimations().map((a) => ({
        state: a.playState,
        time: a.currentTime,
        duration: a.effect.getTiming().duration,
        frames: a.effect
          .getKeyframes()
          .map((k) => ({ transform: k.transform, opacity: k.opacity })),
      })),
    )
    expect(
      animation.some((a) =>
        a.frames.some(
          (k) => k.transform !== 'translate(0,0)' && String(k.transform).includes('translate'),
        ),
      ),
    ).toBe(true)
    await page.waitForTimeout(700)
    const after = await card.boundingBox()
    expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBeGreaterThan(20)
    await card.locator('input').uncheck()
    await expect(frame.locator('#pending [data-task-id="1"]')).toBeVisible()
    await page.waitForTimeout(650)
    await frame.locator('[data-task-id="4"] .delete').click()
    await expect(frame.locator('[data-task-id="4"]')).toHaveCount(0)
    await card.locator('input').check()
    await expect(frame.locator('#done [data-task-id="1"] input')).toBeChecked()
    return {
      enterAdds: true,
      forwardAndReverse: true,
      actualMotion: animation,
      before,
      after,
      deleteRemoves: true,
      remaining: await frame.locator('.task').count(),
    }
  }
  if (key === 'fizz') {
    await expect(frame.locator('.token')).toHaveCount(100)
    const results = []
    for (const [number, result] of [
      [3, 'Boo'],
      [5, 'Scary'],
      [15, 'BooScary'],
    ]) {
      const token = frame.locator('[data-number="' + number + '"]'),
        rect = await token.boundingBox()
      await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
      await expect
        .poll(() => token.locator('.details').evaluate((el) => getComputedStyle(el).opacity))
        .toBe('1')
      await expect(token.locator('.result')).toHaveText(result)
      expect(await token.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('paused')
      await expect
        .poll(async () => Number(await style('[data-number="1"]', 'scale')))
        .toBeLessThan(0.7)
      results.push({
        number,
        result,
        scale: await token.evaluate((el) => getComputedStyle(el).scale),
        otherOpacity: await style('[data-number="1"]', 'opacity'),
      })
    }
    return { count: 100, results, hoveredAnimationPaused: true, otherNumbersReduced: true }
  }
  if (key === 'blob') {
    const first = frame.locator('[data-blob="0"]'),
      second = frame.locator('[data-blob="1"]'),
      initialFirst = await first.locator('.mask').getAttribute('d'),
      initialSecond = await second.locator('.mask').getAttribute('d'),
      before = await first.screenshot()
    await first.hover()
    await expect(first).toHaveAttribute('data-active', 'true')
    const changedFirst = await first.locator('.mask').getAttribute('d')
    expect(changedFirst).not.toBe(initialFirst)
    expect(await second.locator('.mask').getAttribute('d')).toBe(initialSecond)
    const after = await first.screenshot()
    expect(hash(after)).not.toBe(hash(before))
    await second.hover()
    expect(await first.locator('.mask').getAttribute('d')).toBe(initialFirst)
    expect(await second.locator('.mask').getAttribute('d')).not.toBe(initialSecond)
    return {
      firstPathChanged: true,
      secondIndependent: true,
      firstResets: true,
      clippedBeforeSha256: hash(before),
      clippedAfterSha256: hash(after),
    }
  }
  if (key === 'markdown') {
    const newline = String.fromCharCode(10),
      unsafe = '<img src=x onerror=alert(1)> [실행](javascript:alert)'
    await frame.locator('textarea').fill(unsafe)
    await expect(frame.locator('.markdown-preview img')).toHaveCount(0)
    await expect(frame.locator('.markdown-preview a')).toHaveCount(0)
    await expect(frame.locator('.markdown-preview')).toContainText('<img')
    const valid = ['# 새로운 기록', '', '**선명한 문구**를 적었습니다.', '', '[메모](#notes)'].join(
      newline,
    )
    await frame.locator('textarea').fill(valid)
    await expect(frame.locator('.markdown-preview h1')).toHaveText('새로운 기록')
    await expect(frame.locator('.markdown-preview strong')).toHaveText('선명한 문구')
    await expect(frame.locator('.markdown-preview a')).toHaveAttribute('href', '#notes')
    return {
      originalStatic: true,
      newRelatedTextInput: true,
      heading: '새로운 기록',
      strong: '선명한 문구',
      link: '#notes',
      htmlNeverExecuted: true,
      javascriptLinkRejected: true,
    }
  }
  throw Error('UNKNOWN_THIRD_SEMANTIC_KEY')
}

export async function verifyLegacy74ControlsV3({ root, stage, catalog }) {
  const origin = 'http://127.0.0.1:5177',
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'THIRD_PLAN.json'), 'utf8'),
    ).items
  const report = {
    checkedAt: new Date().toISOString(),
    validator: 'legacy74-source-specific-third-native-v1',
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
            const request = route.request()
            if (
              new URL(request.url()).origin === origin &&
              ['GET', 'HEAD'].includes(request.method())
            )
              return route.continue()
            blockedRequests.push({ url: request.url(), method: request.method() })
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
            await expect(frame.locator('header>h1')).toBeVisible()
            const first = await page.locator('iframe').screenshot()
            row.firstCaptureSha256 = hash(first)
            row.observation = await semantic(page, frame, plan.legacy74ControlsV3.behaviorKey)
            await page.waitForTimeout(300)
            const after = await page.locator('iframe').screenshot()
            row.afterCaptureSha256 = hash(after)
            expect(row.afterCaptureSha256).not.toBe(row.firstCaptureSha256)
            row.geometry = await frame.locator('body').evaluate((el) => ({
              documentWidth: document.documentElement.scrollWidth,
              bodyWidth: el.scrollWidth,
              viewport: window.innerWidth,
              scene: (() => {
                const rect = document.querySelector('.scene').getBoundingClientRect()
                return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
              })(),
            }))
            row.overflow =
              row.geometry.documentWidth > width + 1 || row.geometry.bodyWidth > width + 1
            expect(row.overflow).toBe(false)
            expect(errors).toEqual([])
            expect(blockedRequests).toEqual([])
            if (plan.originalStatic) {
              row.originalStatic = true
              row.proofBasis = plan.proofBasis
              row.sourceOnlyActivity = false
            }
            if (plan.timedOnly) {
              row.timedOnly = true
              row.originalInput = 'none'
            }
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
            JSON.stringify(report, null, 2) + String.fromCharCode(10),
          )
        }
    report.complete =
      report.items.length === plans.length * 4 && report.items.every((row) => row.passed)
    await fs.writeFile(
      path.join(stage, 'BEHAVIOR.json'),
      JSON.stringify(report, null, 2) + String.fromCharCode(10),
    )
    return report
  } finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve('apps/lab'),
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/controls/third-stage')
  if (process.argv.includes('author')) await authorLegacy74ControlsV3(root)
  const catalog = await prepareLegacy74ControlsV3({ root, stage })
  await fs.writeFile(
    path.join(stage, 'catalog.json'),
    JSON.stringify(catalog, null, 2) + String.fromCharCode(10),
  )
  if (process.argv.includes('verify')) {
    const report = await verifyLegacy74ControlsV3({ root, stage, catalog })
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
