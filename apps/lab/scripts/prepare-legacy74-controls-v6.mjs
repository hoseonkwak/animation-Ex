/* global document, window, console */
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
const proofName = 'SELF_HOSTED_LEGACY74_CONTROLS_SIXTH_BEHAVIOR_2026-12-10.json'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const shellCss = `*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Arial,'Malgun Gothic',sans-serif}body{padding:clamp(16px,4vw,36px);background:#eff3f7;color:#25384b}main{max-width:870px;margin:auto}header{margin-bottom:22px}header small{color:#6253aa;font-size:11px}h1{font-size:clamp(24px,4vw,36px);line-height:1.3;margin:9px 0;word-break:keep-all;overflow-wrap:anywhere}header p{font-size:13px;color:#5c7182;line-height:1.6;margin:6px 0}.scene{position:relative;padding:clamp(16px,4vw,28px);border:1px solid #d4dde6;border-radius:18px;background:white;overflow:hidden}p{line-height:1.7}button,input,textarea,select{font:inherit}button{cursor:pointer;border:1px solid #b3c2d2;border-radius:9px;padding:10px 14px;background:white;color:#263b50}button:hover{background:#e7edf7}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #e7a758;outline-offset:3px}.caption{font-size:12px;color:#5c7182}footer{font-size:12px;line-height:1.7;color:#687b8c;margin-top:22px}footer a{color:#5c4e99}svg{display:block;max-width:100%}`

const specs = {
  globe: {
    slug: 'pen-01m9csrd3g53f5dee4ykqj31c3',
    title: '좌표를 따라 회전하는 국가 선택 구체',
    section: 'navigation',
    basis:
      '원문 HTML/CSS와 controller는 48개 TEAMS의 이름·국기·FIFA code·lat/lng를 선택 항목으로 만들고 ESP를 기본 선택하며 구형 배치합니다. 실제 정적 helper에서 읽은 48개 이름·코드·좌표 사실만 별도로 추출하고 새 Canvas 구면 투영·좌표 회전과 native select를 독립 제작합니다. 원문 CSS custom picker·외부 지구 이미지·WC 경기 데이터는 복사하지 않으며 공식 대회 명단으로 검증한 것은 아닙니다.',
    html: '<section class="scene globe-scene"><label for="country">48개 참고 항목 중 선택</label><select id="country" aria-describedby="globe-help"></select><canvas role="img" aria-label="국가 좌표 구체"></canvas><output aria-live="polite"></output><p class="caption" id="globe-help">선택하면 실제 위도·경도로 구체가 회전합니다. 앞면의 점을 눌러도 선택할 수 있습니다. 48개 참고 좌표를 사용하며 대회 공식 명단·경기 결과를 검증하거나 표시하지 않습니다. 지구 사진과 원문 custom picker는 복사하지 않았습니다.</p></section>',
    css: '.globe-scene>label{display:block;font-weight:700;margin-bottom:10px}.globe-scene select{width:100%;padding:12px;border:1px solid #a9bbd0;border-radius:8px;background:white}.globe-scene canvas{display:block;width:100%;aspect-ratio:1;max-width:520px;margin:20px auto;background:#eaf0f6;border-radius:50%;cursor:crosshair}.globe-scene output{display:block;text-align:center;font-size:clamp(14px,2.4vw,20px);font-weight:700;min-height:2em}.globe-scene select:focus{outline:3px solid #d6a355;outline-offset:3px}',
    js: 'const teams=[{"code":"ALG","name":"Algeria","flag":"🇩🇿","lat":28.0339,"lng":1.6596},{"code":"ARG","name":"Argentina","flag":"🇦🇷","lat":-38.4161,"lng":-63.6167},{"code":"AUS","name":"Australia","flag":"🇦🇺","lat":-25.2744,"lng":133.7751},{"code":"AUT","name":"Austria","flag":"🇦🇹","lat":47.5162,"lng":14.5501},{"code":"BEL","name":"Belgium","flag":"🇧🇪","lat":50.5039,"lng":4.4699},{"code":"BIH","name":"Bosnia & Herzegovina","flag":"🇧🇦","lat":43.9159,"lng":17.6791},{"code":"BRA","name":"Brazil","flag":"🇧🇷","lat":-14.235,"lng":-51.9253},{"code":"CAN","name":"Canada","flag":"🇨🇦","lat":56.1304,"lng":-106.3468},{"code":"CPV","name":"Cape Verde","flag":"🇨🇻","lat":16.5388,"lng":-23.0418},{"code":"COL","name":"Colombia","flag":"🇨🇴","lat":4.5709,"lng":-74.2973},{"code":"CRO","name":"Croatia","flag":"🇭🇷","lat":45.1,"lng":15.2},{"code":"CUW","name":"Curaçao","flag":"🇨🇼","lat":12.1696,"lng":-68.99},{"code":"CZE","name":"Czech Republic","flag":"🇨🇿","lat":49.8175,"lng":15.473},{"code":"COD","name":"DR Congo","flag":"🇨🇩","lat":-4.0383,"lng":21.7587},{"code":"ECU","name":"Ecuador","flag":"🇪🇨","lat":-1.8312,"lng":-78.1834},{"code":"EGY","name":"Egypt","flag":"🇪🇬","lat":26.8206,"lng":30.8025},{"code":"ENG","name":"England","flag":"🏴󠁧󠁢󠁥󠁮󠁧󠁿","lat":52.3555,"lng":-1.1743},{"code":"FRA","name":"France","flag":"🇫🇷","lat":46.2276,"lng":2.2137},{"code":"GER","name":"Germany","flag":"🇩🇪","lat":51.1657,"lng":10.4515},{"code":"GHA","name":"Ghana","flag":"🇬🇭","lat":7.9465,"lng":-1.0232},{"code":"HAI","name":"Haiti","flag":"🇭🇹","lat":18.9712,"lng":-72.2852},{"code":"IRN","name":"Iran","flag":"🇮🇷","lat":32.4279,"lng":53.688},{"code":"IRQ","name":"Iraq","flag":"🇮🇶","lat":33.2232,"lng":43.6793},{"code":"CIV","name":"Ivory Coast","flag":"🇨🇮","lat":7.54,"lng":-5.5471},{"code":"JPN","name":"Japan","flag":"🇯🇵","lat":36.2048,"lng":138.2529},{"code":"JOR","name":"Jordan","flag":"🇯🇴","lat":30.5852,"lng":36.2384},{"code":"MEX","name":"Mexico","flag":"🇲🇽","lat":23.6345,"lng":-102.5528},{"code":"MAR","name":"Morocco","flag":"🇲🇦","lat":31.7917,"lng":-7.0926},{"code":"NED","name":"Netherlands","flag":"🇳🇱","lat":52.1326,"lng":5.2913},{"code":"NZL","name":"New Zealand","flag":"🇳🇿","lat":-40.9006,"lng":174.886},{"code":"NOR","name":"Norway","flag":"🇳🇴","lat":60.472,"lng":8.4689},{"code":"PAN","name":"Panama","flag":"🇵🇦","lat":8.538,"lng":-80.7821},{"code":"PAR","name":"Paraguay","flag":"🇵🇾","lat":-23.4425,"lng":-58.4438},{"code":"POR","name":"Portugal","flag":"🇵🇹","lat":39.3999,"lng":-8.2245},{"code":"QAT","name":"Qatar","flag":"🇶🇦","lat":25.3548,"lng":51.1839},{"code":"KSA","name":"Saudi Arabia","flag":"🇸🇦","lat":23.8859,"lng":45.0792},{"code":"SCO","name":"Scotland","flag":"🏴󠁧󠁢󠁳󠁣󠁴󠁿","lat":56.4907,"lng":-4.2026},{"code":"SEN","name":"Senegal","flag":"🇸🇳","lat":14.4974,"lng":-14.4524},{"code":"RSA","name":"South Africa","flag":"🇿🇦","lat":-30.5595,"lng":22.9375},{"code":"KOR","name":"South Korea","flag":"🇰🇷","lat":35.9078,"lng":127.7669},{"code":"ESP","name":"Spain","flag":"🇪🇸","lat":40.4637,"lng":-3.7492},{"code":"SWE","name":"Sweden","flag":"🇸🇪","lat":60.1282,"lng":18.6435},{"code":"SUI","name":"Switzerland","flag":"🇨🇭","lat":46.8182,"lng":8.2275},{"code":"TUN","name":"Tunisia","flag":"🇹🇳","lat":33.8869,"lng":9.5375},{"code":"TUR","name":"Turkey","flag":"🇹🇷","lat":38.9637,"lng":35.2433},{"code":"USA","name":"USA","flag":"🇺🇸","lat":37.0902,"lng":-95.7129},{"code":"URU","name":"Uruguay","flag":"🇺🇾","lat":-32.5228,"lng":-55.7658},{"code":"UZB","name":"Uzbekistan","flag":"🇺🇿","lat":41.3775,"lng":64.5853}];const canvas=document.querySelector(\'canvas\'),ctx=canvas.getContext(\'2d\'),select=document.querySelector(\'select\'),output=document.querySelector(\'output\');let selected=teams.find(t=>t.code===\'ESP\'),yaw=selected.lng,pitch=selected.lat,size=0,points=[],generation=0,animating=false;for(const team of teams){const option=document.createElement(\'option\');option.value=team.code;option.textContent=team.flag+\' \'+team.name;select.append(option)}select.value=selected.code;function project(lat,lng){const p=lat*Math.PI/180,l=(lng-yaw)*Math.PI/180,t=pitch*Math.PI/180,x=Math.cos(p)*Math.sin(l),y=Math.sin(p),z=Math.cos(p)*Math.cos(l);return{x:size/2+x*size*.42,y:size/2-(y*Math.cos(t)-z*Math.sin(t))*size*.42,z:y*Math.sin(t)+z*Math.cos(t)}}function line(points){ctx.beginPath();let started=false;for(const point of points){if(point.z<0){started=false;continue}if(!started){ctx.moveTo(point.x,point.y);started=true}else ctx.lineTo(point.x,point.y)}ctx.stroke()}function draw(){ctx.clearRect(0,0,size,size);const radius=size*.42,gradient=ctx.createRadialGradient(size*.4,size*.35,0,size*.5,size*.5,radius);gradient.addColorStop(0,\'#345875\');gradient.addColorStop(1,\'#152b49\');ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(size/2,size/2,radius,0,Math.PI*2);ctx.fill();ctx.strokeStyle=\'#9ab1bf55\';ctx.lineWidth=1;for(let lat=-60;lat<=60;lat+=30)line(Array.from({length:121},(_,i)=>project(lat,i*3-180)));for(let lng=-180;lng<180;lng+=30)line(Array.from({length:61},(_,i)=>project(i*3-90,lng)));points=teams.map(team=>({...project(team.lat,team.lng),code:team.code}));for(const point of points.slice().sort((a,b)=>a.z-b.z)){if(point.z<0)continue;const active=point.code===selected.code;ctx.beginPath();ctx.fillStyle=active?\'#ffd58c\':\'#d0e4ee\';ctx.arc(point.x,point.y,active?7:3,0,Math.PI*2);ctx.fill();if(active){ctx.strokeStyle=\'#ffe9bf\';ctx.lineWidth=1;ctx.beginPath();ctx.arc(point.x,point.y,13,0,Math.PI*2);ctx.stroke()}}output.textContent=selected.flag+\' \'+selected.name+\' · \'+selected.lat.toFixed(4)+\'°, \'+selected.lng.toFixed(4)+\'°\';canvas.setAttribute(\'aria-label\',selected.name+\' 선택 위치, 위도 \'+selected.lat+\' 경도 \'+selected.lng)}function choose(code){const next=teams.find(t=>t.code===code);if(!next)return;selected=next;select.value=next.code;const initialYaw=yaw,initialPitch=pitch,targetYaw=yaw+(((next.lng-yaw+540)%360)-180),targetPitch=next.lat,start=window.performance.now(),current=++generation;animating=true;function tick(now){if(current!==generation)return;const progress=Math.min(1,(now-start)/600),ease=1-Math.pow(1-progress,3);yaw=initialYaw+(targetYaw-initialYaw)*ease;pitch=initialPitch+(targetPitch-initialPitch)*ease;draw();if(progress<1)window.requestAnimationFrame(tick);else animating=false}window.requestAnimationFrame(tick)}select.addEventListener(\'change\',()=>choose(select.value));canvas.addEventListener(\'click\',event=>{const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;const hit=points.filter(p=>p.z>0).map(p=>({...p,d:Math.hypot(p.x-x,p.y-y)})).sort((a,b)=>a.d-b.d)[0];if(hit&&hit.d<14)choose(hit.code)});function resize(){size=canvas.getBoundingClientRect().width;const ratio=window.devicePixelRatio||1;canvas.width=Math.round(size*ratio);canvas.height=Math.round(size*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);draw()}const observer=new window.ResizeObserver(resize);observer.observe(canvas);resize();window.addEventListener(\'pagehide\',()=>{generation++;observer.disconnect()});Object.defineProperty(window,\'__legacy74Globe\',{value:()=>Object.freeze({selected:Object.freeze({...selected}),yaw,pitch,animating,size,points:Object.freeze(points.map(p=>Object.freeze({...p})))}),writable:false,configurable:false});',
    check:
      '48 literal coordinate records source-bound; actual native country selections rotate sphere to selected real latitude/longitude and update visible label; actual front-point pointer selection changes country; Canvas PNG/selected projected center prove actual rendering, not only a status label.',
  },
}

export async function authorLegacy74ControlsV6(root) {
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
        title: meta.contentType.includes('css') ? '원문 CSS 구체 배치 근거' : spec.title,
        summary: spec.basis,
        referenceOnly: true,
        serviceAssetReuse: false,
      })
    }

    const gapReport = JSON.parse(
      await fs.readFile(
        path.join(base, 'controls/source-gap-fetch-2026-12-10/SOURCE_GAP_FETCH_REPORT.json'),
        'utf8',
      ),
    )
    for (const row of gapReport.rows.filter(
      (row) =>
        row.slug === spec.slug &&
        row.status === 'read' &&
        row.httpStatus === 200 &&
        /(css|javascript)/.test(row.contentType),
    )) {
      const bytes = await fs.readFile(
        path.join(base, 'controls/source-gap-fetch-2026-12-10', row.privateFile),
      )
      if (hash(bytes) !== row.sha256) throw Error('SOURCE_REFERENCE_SHA_MISMATCH')
      if (
        references.some(
          (reference) => reference.sourceUrl === row.url && reference.sourceSha256 === row.sha256,
        )
      )
        continue
      references.push({
        sourceUrl: row.url,
        sourceSha256: row.sha256,
        observedPenUrl: item.source.canonicalUrl,
        title: row.contentType.includes('javascript')
          ? '원문 JavaScript 국가 선택 항목 구성 근거'
          : '원문 CSS 구체 배치 근거',
        summary: spec.basis,
        referenceOnly: true,
        serviceAssetReuse: false,
      })
    }
    const helperUrl =
      'https://019dd441-4eba-7e74-8b4a-3c37cf52a87e.codepenusercontent.com/script.js'
    const helperBytes = await fs.readFile(
      path.join(
        base,
        'controls/source-gap-fetch-2026-12-10/static-imports/b5c490e9fe2e1a0e06be64b77ccf735ac71838751e23ef94f6f38b360041c863.bin',
      ),
    )
    if (hash(helperBytes) !== 'a6a02bcd35ad8bbff7d4f35a11ddf317bbd8c2dfd89353a95c20e06ff2493d8f')
      throw Error('48_TEAM_FACTS_CHANGED')
    references.push({
      sourceUrl: helperUrl,
      sourceSha256: hash(helperBytes),
      observedPenUrl: item.source.canonicalUrl,
      title: '정적 helper의 48개 항목 사실 자료',
      summary:
        '원문 controller가 정확히 import한 helper의 이름·코드·국기·좌표 사실만 참조했으며 소스 프로그램·WC 경기 배열은 복사하지 않았습니다.',
      referenceOnly: true,
      serviceAssetReuse: false,
    })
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
      legacy74ControlsV6: { behaviorKey: key, suggestedSection: spec.section },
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
    path.join(root, sourceRoot, 'SIXTH_PLAN.json'),
    JSON.stringify(
      {
        decision: 'D-080',
        items: plans,
        holds: [],
      },
      null,
      2,
    ) + String.fromCharCode(10),
  )
  return plans
}

export async function prepareLegacy74ControlsV6({ root, stage }) {
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRoot, 'SIXTH_PLAN.json'), 'utf8'),
  ).items
  return prepareLegacy74Controls({ root, stage, plans })
}

export async function mergeLegacy74SixthFeatureProofs(base, root) {
  const additional = JSON.parse(
      await fs.readFile(path.join(root, '../../docs/evidence', proofName), 'utf8'),
    ),
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'SIXTH_PLAN.json'), 'utf8'),
    ).items,
    newSlugs = new Set(plans.map((plan) => plan.slug)),
    oldSlugs = new Set(base.items.map((row) => row.slug))
  if (
    !base.complete ||
    !additional.complete ||
    additional.items.length !== plans.length * 4 ||
    additional.items.some((row) => oldSlugs.has(row.slug) || !newSlugs.has(row.slug))
  )
    throw Error('INVALID_LEGACY74_SIXTH_FEATURE_PROOF')
  return { ...base, items: [...base.items, ...additional.items] }
}

async function semantic(page, frame) {
  const canvas = frame.locator('canvas'),
    select = frame.locator('select'),
    read = () => canvas.evaluate(() => window.__legacy74Globe())
  await expect(select.locator('option')).toHaveCount(48)
  await expect(select).toHaveValue('ESP')
  const initial = await read()
  const first = hash(await canvas.screenshot())
  const selections = []
  for (const code of ['BRA', 'KOR']) {
    await select.selectOption(code)
    await expect.poll(async () => (await read()).animating).toBe(false)
    const state = await read(),
      point = state.points.find((p) => p.code === code)
    expect(Math.abs(point.x - state.size / 2)).toBeLessThan(0.1)
    expect(Math.abs(point.y - state.size / 2)).toBeLessThan(0.1)
    expect(point.z).toBeGreaterThan(0.999)
    expect(state.pitch).toBeCloseTo(state.selected.lat, 5)
    const angle = ((state.yaw - state.selected.lng) * Math.PI) / 180
    expect(Math.atan2(Math.sin(angle), Math.cos(angle))).toBeCloseTo(0, 5)
    await expect(frame.locator('output')).toContainText(state.selected.name)
    await expect(frame.locator('output')).toContainText(state.selected.lat.toFixed(4))
    selections.push(state.selected)
  }
  const state = await read(),
    eligible = state.points.filter(
      (p) =>
        p.code !== state.selected.code &&
        p.z > 0.3 &&
        Math.hypot(p.x - state.size / 2, p.y - state.size / 2) > 20,
    ),
    target = eligible.find((p) =>
      state.points.every(
        (other) =>
          other.code === p.code || other.z < 0 || Math.hypot(other.x - p.x, other.y - p.y) > 10,
      ),
    )
  expect(target).toBeTruthy()
  const rect = await canvas.boundingBox()
  await page.mouse.click(rect.x + target.x, rect.y + target.y)
  await expect(select).toHaveValue(target.code)
  await expect.poll(async () => (await read()).animating).toBe(false)
  const final = await read(),
    after = hash(await canvas.screenshot())
  expect(first).not.toBe(after)
  return {
    count: 48,
    initial: initial.selected,
    selectedByNative: selections,
    pointerTarget: target,
    final: final.selected,
    canvasFirstSha256: first,
    canvasAfterSha256: after,
    actualLatitudeLongitudeProjection: true,
  }
}

export async function verifyLegacy74ControlsV6({ root, stage, catalog }) {
  const origin = 'http://127.0.0.1:5177',
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'SIXTH_PLAN.json'), 'utf8'),
    ).items
  const report = {
    checkedAt: new Date().toISOString(),
    validator: 'legacy74-source-specific-sixth-native-v1',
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
            row.observation = await semantic(page, frame, plan.legacy74ControlsV6.behaviorKey)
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
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/controls/sixth-stage')
  if (process.argv.includes('author')) await authorLegacy74ControlsV6(root)
  const catalog = await prepareLegacy74ControlsV6({ root, stage })
  await fs.writeFile(
    path.join(stage, 'catalog.json'),
    JSON.stringify(catalog, null, 2) + String.fromCharCode(10),
  )
  if (process.argv.includes('verify')) {
    const report = await verifyLegacy74ControlsV6({ root, stage, catalog })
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
