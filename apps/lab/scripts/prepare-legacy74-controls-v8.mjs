import console from 'node:console'
/* global document, window, getComputedStyle, DOMMatrixReadOnly */
import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { URL, fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { format } from 'prettier'
import { chromium, expect } from '@playwright/test'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
import { prepareLegacy74Controls } from './prepare-legacy74-controls.mjs'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'
const hash = (b) => createHash('sha256').update(b).digest('hex')
const sourceRoot = 'content/legacy74-reconstructions',
  planName = 'EIGHTH_PLAN.json',
  proofName = 'SELF_HOSTED_LEGACY74_CONTROLS_EIGHTH_BEHAVIOR_2026-12-10.json'
const referenceUrl = 'https://css-tricks.com/almanac/functions/t/translate3d/',
  referenceHash = '42006a510177b6f428b4c52f67cce8ffd2c8c0f166ef4c4ef54a5d65376d67bf'
const shell = `*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Arial,'Malgun Gothic',sans-serif}body{background:#eef2f8;color:#1b3048;padding:clamp(14px,3vw,30px)}main{max-width:880px;margin:auto}h1{font-size:clamp(25px,4vw,36px);line-height:1.3;word-break:keep-all}header p,footer{font-size:13px;line-height:1.7;color:#52647c}small{color:#6752b4}.scene{background:white;border:1px solid #d4ddec;border-radius:18px;padding:clamp(12px,3vw,24px)}.controls{display:flex;flex-wrap:wrap;gap:12px;align-items:end}.controls label{display:grid;gap:6px;font-size:12px;min-width:70px}.controls input[type=number]{width:85px;border:1px solid #b5c5d6;border-radius:7px;padding:9px;font:inherit}.controls label.toggle{display:flex;align-items:center;gap:8px}.controls button{border:1px solid #b5c5d6;border-radius:8px;padding:10px 14px;background:#f3f6ff;color:#273d5f;cursor:pointer}input:focus-visible,button:focus-visible{outline:3px solid #806cd6;outline-offset:2px}.caption{font-size:12px;line-height:1.7;color:#61738a}output{display:block;white-space:normal;overflow-wrap:anywhere;font:12px/1.7 monospace;margin-top:14px}.board{position:relative;height:270px;border:1px solid #dfe5ef;border-radius:12px;margin:18px 0;background:linear-gradient(#a0b1c21c 1px,transparent 1px),linear-gradient(90deg,#a0b1c21c 1px,transparent 1px),#f7f9fc;background-size:20px 20px}.card{position:absolute;left:50%;top:50%;width:86px;height:86px;margin:-43px 0 0 -43px;display:grid;place-items:center;text-align:center;border-radius:14px;background:#6253ba;color:white;box-shadow:0 10px 20px #43368525;border:2px solid #ffffffb3;font-weight:700;transform-style:preserve-3d}.ghost{position:absolute;width:86px;height:86px;left:50%;top:50%;margin:-43px 0 0 -43px;border:2px dashed #8b9baf;border-radius:14px}.panels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.panel h2{font-size:14px;margin:15px 0 5px}.panel .board{margin-top:8px}.axis-label{position:absolute;font:12px monospace;color:#6c7b8e;left:12px;top:12px}footer{margin-top:20px}footer a{color:#6752b4}@media(max-width:600px){.panels{grid-template-columns:1fr}.controls{gap:10px}.board{height:240px}}`
const number = (id, label, value, min, max, step = 10) =>
  `<label>${label}<input id="${id}" type="number" value="${value}" min="${min}" max="${max}" step="${step}"></label>`
const reset = '<button id="reset" type="button">처음 값으로</button>'
const specifications = {
  ByLdvNo: {
    title: 'X·Y·Z 좌표로 옮기는 카드',
    section: 'graphics',
    purpose:
      '글 도입이 세 축의 이동과 40,-20,100px 조합을 설명합니다. 새 좌표 눈금과 개별 숫자 입력으로 실제 카드의 세 축 위치를 조절하도록 독립 제작했습니다.',
    html: `<div class="controls">${number('x', 'X (px)', 40, -50, 50)}${number('y', 'Y (px)', -20, -40, 40)}${number('z', 'Z (px)', 100, -100, 140)}${reset}</div><div class="board axes"><span class="axis-label">X → · Y ↓ · Z 앞/뒤</span><div class="ghost"></div><div class="card mover">3D<br>좌표</div></div><output aria-live="polite"></output>`,
    css: '.axes{perspective:600px}.mover{background:linear-gradient(135deg,#7a5aca,#3c89ac)}',
    js: `const card=document.querySelector('.mover'),out=document.querySelector('output'),ids=['x','y','z'];function draw(){const values=ids.map(id=>{const el=document.getElementById(id);return Math.max(+el.min,Math.min(+el.max,+el.value||0))});card.style.transform='translate3d('+values.map(v=>v+'px').join(',')+')';out.textContent='translate3d('+values.join('px, ')+'px)'}ids.forEach(id=>document.getElementById(id).addEventListener('input',draw));document.querySelector('#reset').addEventListener('click',()=>{[40,-20,100].forEach((v,i)=>document.getElementById(ids[i]).value=v);draw()});draw()`,
  },
  KwgvEBz: {
    title: '부모의 원근감이 만드는 Z축 거리',
    section: 'graphics',
    purpose:
      '글의 해당 Pen 앞뒤 설명은 translateZ 자체만으로 크기 차이가 보이지 않으며 부모 perspective600px가 있어야 앞뒤 투영이 보인다고 구분합니다. 같은 카드 두 장과 원근 토글/Z 입력을 새로 만들었습니다.',
    html: `<div class="controls">${number('z', 'Z (px)', 100, -100, 120)}<label class="toggle"><input id="perspective" type="checkbox" checked>오른쪽 원근감</label>${reset}</div><div class="panels"><div class="panel"><h2>perspective 없음</h2><div class="board flat"><div class="ghost"></div><div class="card flat-card">평면</div></div></div><div class="panel"><h2>부모 perspective: 600px</h2><div class="board depth"><div class="ghost"></div><div class="card depth-card">원근</div></div></div></div><output aria-live="polite"></output>`,
    css: '.depth{perspective:600px}.flat-card{background:#478491}.depth-card{background:#8757b4}',
    js: `const z=document.querySelector('#z'),toggle=document.querySelector('#perspective'),depth=document.querySelector('.depth');function draw(){const v=Math.max(-100,Math.min(120,+z.value||0));document.querySelectorAll('.card').forEach(card=>card.style.transform='translate3d(0,0,'+v+'px)');depth.style.perspective=toggle.checked?'600px':'none';document.querySelector('output').textContent='같은 Z '+v+'px · 오른쪽 perspective '+(toggle.checked?'600px':'none')}z.addEventListener('input',draw);toggle.addEventListener('change',draw);document.querySelector('#reset').addEventListener('click',()=>{z.value=100;toggle.checked=true;draw()});draw()`,
  },
  qEaXvLK: {
    title: '80·0·−100px에 놓인 세 장의 카드',
    section: 'card',
    purpose:
      '글 Basic usage는 부모 perspective800px와 앞80/가운데0/뒤-100px인 세 카드를 설명합니다. 서로 비교 가능한 새 카드 세 장과 깊이 오프셋·평면화·원위치 입력을 독립 제작했습니다.',
    html: `<div class="controls">${number('offset', '전체 Z 오프셋', 0, -40, 40)}<button id="flatten" type="button">세 장을 같은 평면에</button>${reset}</div><div class="board deck">${[80, 0, -100].map((z, i) => `<div class="card depth-${i}" data-base="${z}" style="left:${[22, 50, 78][i]}%"><span>${['앞', '중간', '뒤'][i]}<br><b>${z}px</b></span></div>`).join('')}</div><output aria-live="polite"></output>`,
    css: '.deck{perspective:800px}.deck .card{width:64px;height:96px;margin:-48px 0 0 -32px;font-size:12px}.depth-0{background:#b36750}.depth-1{background:#567faa}.depth-2{background:#645292}',
    js: `const input=document.querySelector('#offset');let flat=false;function draw(){const offset=Math.max(-40,Math.min(40,+input.value||0));const values=[];document.querySelectorAll('.deck .card').forEach(c=>{const z=(flat?0:+c.dataset.base)+offset;c.style.transform='translate3d(0,0,'+z+'px)';c.querySelector('b').textContent=z+'px';values.push(z)});document.querySelector('output').textContent='perspective: 800px · Z: '+values.join(' / ')+'px'}input.addEventListener('input',draw);document.querySelector('#flatten').addEventListener('click',()=>{flat=true;input.value=0;draw()});document.querySelector('#reset').addEventListener('click',()=>{flat=false;input.value=0;draw()});draw()`,
  },
  LERjaaJ: {
    title: '회전과 이동, 선언 순서를 바꾸면',
    section: 'graphics',
    purpose:
      '글의 Combining 절과 해당 Pen은 translate3d와 rotateY의 선언 순서가 서로 다른 위치를 만든다고 설명합니다. 두 패널을 새로 그려 같은 각도·거리를 두 순서에 적용하고 실제 행렬과 투영 차이를 관찰하도록 제작했습니다.',
    html: `<div class="controls">${number('angle', 'Y 회전 (deg)', 45, 0, 55, 5)}${number('z', 'Z 거리 (px)', 100, 0, 120)}${reset}</div><div class="panels"><div class="panel"><h2>translate3d → rotateY 선언</h2><div class="board order-a"><div class="ghost"></div><div class="card">T · R</div></div></div><div class="panel"><h2>rotateY → translate3d 선언</h2><div class="board order-b"><div class="ghost"></div><div class="card">R · T</div></div></div></div><output aria-live="polite"></output>`,
    css: '.order-a,.order-b{perspective:600px}.order-a .card{background:#547fab}.order-b .card{background:#b07753}.order-b .card,.order-a .card{width:74px;height:88px;margin:-44px 0 0 -37px}',
    js: `const angle=document.querySelector('#angle'),z=document.querySelector('#z');function draw(){const a=Math.max(0,Math.min(55,+angle.value||0)),v=Math.max(0,Math.min(120,+z.value||0)),t='translate3d(0,0,'+v+'px)',r='rotateY('+a+'deg)';document.querySelector('.order-a .card').style.transform=t+' '+r;document.querySelector('.order-b .card').style.transform=r+' '+t;document.querySelector('output').textContent='같은 '+a+'° / '+v+'px · CSS 함수는 오른쪽부터 적용됩니다.'}angle.addEventListener('input',draw);z.addEventListener('input',draw);document.querySelector('#reset').addEventListener('click',()=>{angle.value=45;z.value=100;draw()});draw()`,
  },
}
export async function authorLegacy74ControlsV8(root) {
  const base = path.join(root, '.wrangler/conversion-74-2026-12-10'),
    reference = await fs.readFile(path.join(base, 'translate3d-primary.html')),
    inventory = JSON.parse(await fs.readFile(path.join(base, 'inventory.json'))).items
  if (hash(reference) !== referenceHash) throw Error('TRANSLATE3D_REFERENCE_CHANGED')
  const plans = []
  for (const [penId, spec] of Object.entries(specifications)) {
    if (!reference.includes(Buffer.from(penId))) throw Error('REFERENCE_PEN_MISSING')
    const item = inventory.find((i) => i.preview.penId === penId)
    if (!item) throw Error('INVENTORY_PEN_MISSING')
    const directory = path.join(root, sourceRoot, item.slug)
    await fs.mkdir(directory, { recursive: true })
    const notice =
      '원본 코드와 실행 화면은 확보하지 못했습니다. 공개 글의 해당 예제 설명을 바탕으로 새 코드와 도형을 독립 제작했으며 원본 화면·추가 동작의 동일성은 확인하지 않았습니다. 관련 3D 연습 입력은 새로 추가했습니다.'
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${spec.title}</title><link rel="stylesheet" href="main.css"></head><body><main><header><small>재구성 예제 · 3D 연습 입력 추가</small><h1>${spec.title}</h1><p>세 축의 실제 CSS 변환과 투영을 직접 비교하세요.</p></header><section class="scene">${spec.html}<p class="caption">${notice}</p></section><footer>독립 제작: Kwak Motion Lab · MIT<br>원본 Pen 제작자 미확인 (기존 수집 표기: anon). 참고 글 저자와 Pen 제작자를 동일 인물로 간주하지 않습니다.<br><a href="${item.source.canonicalUrl}" target="_blank" rel="noreferrer noopener">원본 CodePen</a> · <a href="${referenceUrl}" target="_blank" rel="noreferrer noopener">설명 참고 글</a></footer></main><script src="main.js"></script></body></html>`
    const files = []
    for (const [name, content, parser] of [
      ['/index.html', html, 'html'],
      ['/main.css', shell + '\n' + spec.css, 'css'],
      ['/main.js', '/* global document */\n' + spec.js, 'babel'],
    ]) {
      const bytes = Buffer.from(
        await format(content, {
          parser,
          semi: false,
          singleQuote: true,
          printWidth: 100,
          endOfLine: 'lf',
        }),
      )
      await fs.writeFile(path.join(directory, name), bytes)
      files.push({ path: name, sha256: hash(bytes), bytes: bytes.length })
    }
    plans.push({
      slug: item.slug,
      penId,
      title: spec.title,
      kind: 'authored',
      author: 'Kwak Motion Lab',
      sourceCodeCopied: false,
      sourceCanonicalUrl: item.source.canonicalUrl,
      referenceCreator: '미확인 (기존 수집 표기: anon; 참고 글 저자와 구분)',
      licenseCode: 'MIT',
      label: '재구성 예제',
      referenceStatus: 'not-verified',
      notice,
      basis: spec.purpose,
      sourceMaterials: [
        {
          sourceUrl: referenceUrl,
          sourceSha256: referenceHash,
          observedPenUrl: item.source.canonicalUrl,
          title: 'translate3d() 공식 설명의 해당 Pen 문맥',
          summary: spec.purpose,
          referenceOnly: true,
          serviceAssetReuse: false,
        },
      ],
      runtimeOrigins: [],
      legacy74ControlsV8: { behaviorKey: penId, suggestedSection: spec.section },
      originalStatic: true,
      proofBasis: 'reference-described-3d-concept-with-related-practice-input',
      sourceOnlyActivity: false,
      originalInput: 'not-observed',
      semanticCheck:
        'Actual target CSS DOMMatrix translations/rotation and perspective-projected geometry change for this specific 3D concept, then return through native related practice controls; PNG evidence in both viewports and two restarts. Not original motion validation.',
      files,
      sourceSignature: hash(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
    })
  }
  await fs.writeFile(
    path.join(root, sourceRoot, planName),
    await format(JSON.stringify({ decision: 'D-080', items: plans, holds: [] }), {
      parser: 'json',
      printWidth: 100,
      endOfLine: 'lf',
    }),
  )
  return plans
}
export async function prepareLegacy74ControlsV8({ root, stage }) {
  const plans = JSON.parse(await fs.readFile(path.join(root, sourceRoot, planName))).items
  return prepareLegacy74Controls({ root, stage, plans })
}
export async function mergeLegacy74EighthFeatureProofs(base, root) {
  const extra = JSON.parse(await fs.readFile(path.join(root, '../../docs/evidence', proofName))),
    plans = JSON.parse(await fs.readFile(path.join(root, sourceRoot, planName))).items,
    slugs = new Set(plans.map((p) => p.slug)),
    old = new Set(base.items.map((r) => r.slug))
  if (
    !base.complete ||
    !extra.complete ||
    extra.validator !== 'legacy74-source-specific-eighth-native-v1' ||
    extra.validatorSourceSha256 !== hash(await fs.readFile(import.meta.filename)) ||
    extra.items.length !== plans.length * 4
  )
    throw Error('INVALID_LEGACY74_EIGHTH_PROOF')
  const identities = new Set()
  for (const row of extra.items) {
    const plan = plans.find((p) => p.slug === row.slug),
      id = row.slug + ':' + row.width + 'x' + row.height + ':' + row.run
    if (
      !plan ||
      old.has(row.slug) ||
      !slugs.has(row.slug) ||
      row.sourceSignature !== plan.sourceSignature ||
      !row.passed ||
      row.originalStatic !== true ||
      row.sourceOnlyActivity !== false ||
      identities.has(id) ||
      !['1280x800', '390x844'].includes(row.width + 'x' + row.height) ||
      ![1, 2].includes(row.run)
    )
      throw Error('LEGACY74_EIGHTH_IDENTITY_FAILED')
    identities.add(id)
  }
  return { ...base, items: [...base.items, ...extra.items] }
}
async function sample(frame, selector) {
  return frame.locator(selector).evaluateAll((es) =>
    es.map((el) => {
      const s = getComputedStyle(el),
        m = new DOMMatrixReadOnly(s.transform),
        r = el.getBoundingClientRect(),
        p = el.parentElement.getBoundingClientRect()
      return {
        matrix: { m11: m.m11, m13: m.m13, m31: m.m31, m33: m.m33, x: m.m41, y: m.m42, z: m.m43 },
        rect: {
          x: r.x,
          y: r.y,
          width: r.width,
          height: r.height,
          right: r.right,
          bottom: r.bottom,
        },
        parent: {
          x: p.x,
          y: p.y,
          width: p.width,
          height: p.height,
          right: p.right,
          bottom: p.bottom,
        },
        perspective: getComputedStyle(el.parentElement).perspective,
      }
    }),
  )
}
const close = (a, b, t = 0.05) => expect(Math.abs(a - b)).toBeLessThanOrEqual(t)
async function semantic(frame, id, captureDirectory, prefix) {
  const captureMetadata = []
  const target = (await frame.locator('.panels').count())
    ? frame.locator('.panels')
    : frame.locator('.board')
  const capture = async () => {
      const bytes = await target.screenshot(),
        name =
          prefix + '-concept-' + ['before', 'changed', 'restored'][captureMetadata.length] + '.png'
      await fs.mkdir(captureDirectory, { recursive: true })
      await fs.writeFile(path.join(captureDirectory, name), bytes)
      const sha256 = hash(bytes)
      captureMetadata.push({ name, sha256, bytes: bytes.length })
      return sha256
    },
    before = await sample(frame, '.card'),
    firstStageSha256 = await capture()
  let changed, restored, extra
  if (id === 'ByLdvNo') {
    close(before[0].matrix.x, 40)
    close(before[0].matrix.y, -20)
    close(before[0].matrix.z, 100)
    expect(before[0].perspective).toBe('600px')
    close(before[0].rect.width, (86 * 600) / 500, 0.2)
    for (const [name, value] of [
      ['x', '-30'],
      ['y', '30'],
      ['z', '-80'],
    ])
      await frame.locator('#' + name).fill(value)
    changed = await sample(frame, '.card')
    close(changed[0].matrix.x, -30)
    close(changed[0].matrix.y, 30)
    close(changed[0].matrix.z, -80)
    expect(changed[0].rect.width).toBeLessThan(before[0].rect.width - 10)
  } else if (id === 'KwgvEBz') {
    close(before[0].matrix.z, 100)
    close(before[1].matrix.z, 100)
    expect(before[0].perspective).toBe('none')
    expect(before[1].perspective).toBe('600px')
    close(before[0].rect.width, 86, 0.2)
    close(before[1].rect.width, (86 * 600) / 500, 0.2)
    expect(before[1].rect.width).toBeGreaterThan(before[0].rect.width + 10)
    await frame.locator('#perspective').uncheck()
    const flat = await sample(frame, '.card')
    close(flat[0].rect.width, flat[1].rect.width)
    expect(flat[1].perspective).toBe('none')
    await frame.locator('#perspective').check()
    await frame.locator('#z').fill('-100')
    changed = await sample(frame, '.card')
    close(changed[0].matrix.z, -100)
    close(changed[1].matrix.z, -100)
    expect(changed[1].rect.width).toBeLessThan(changed[0].rect.width - 5)
    extra = { withoutPerspective: flat }
  } else if (id === 'qEaXvLK') {
    before.forEach((s, i) => {
      close(s.matrix.z, [80, 0, -100][i])
      expect(s.perspective).toBe('800px')
      close(s.rect.width, (64 * 800) / (800 - [80, 0, -100][i]), 0.2)
    })
    expect(before[0].rect.width).toBeGreaterThan(before[1].rect.width)
    expect(before[1].rect.width).toBeGreaterThan(before[2].rect.width)
    await frame.locator('#flatten').click()
    const flat = await sample(frame, '.card')
    flat.forEach((s) => close(s.matrix.z, 0))
    close(flat[0].rect.width, flat[2].rect.width)
    await frame.locator('#reset').click()
    await frame.locator('#offset').fill('30')
    changed = await sample(frame, '.card')
    changed.forEach((s, i) => close(s.matrix.z, [110, 30, -70][i]))
    extra = { flattened: flat }
  } else if (id === 'LERjaaJ') {
    close(before[0].matrix.x, 0)
    before.forEach((s) => {
      expect(s.perspective).toBe('600px')
      close(s.matrix.m11, Math.cos(Math.PI / 4))
      close(s.matrix.m13, -Math.sin(Math.PI / 4))
      close(s.matrix.m31, Math.sin(Math.PI / 4))
      close(s.matrix.m33, Math.cos(Math.PI / 4))
    })
    close(before[0].matrix.z, 100)
    close(before[1].matrix.x, Math.sin(Math.PI / 4) * 100)
    close(before[1].matrix.z, Math.cos(Math.PI / 4) * 100)
    await frame.locator('#angle').fill('0')
    const aligned = await sample(frame, '.card')
    close(aligned[0].matrix.x, aligned[1].matrix.x)
    close(aligned[0].matrix.z, aligned[1].matrix.z)
    await frame.locator('#angle').fill('30')
    await frame.locator('#z').fill('60')
    changed = await sample(frame, '.card')
    close(changed[0].matrix.x, 0)
    close(changed[0].matrix.z, 60)
    close(changed[1].matrix.x, 30)
    close(changed[1].matrix.z, Math.cos(Math.PI / 6) * 60)
    expect(Math.abs(changed[0].rect.width - changed[1].rect.width)).toBeGreaterThan(1)
    extra = { zeroRotation: aligned }
  } else throw Error('UNSUPPORTED_3D_CONCEPT')
  const changedStageSha256 = await capture()
  expect(changedStageSha256).not.toBe(firstStageSha256)
  await frame.locator('#reset').click()
  restored = await sample(frame, '.card')
  before.forEach((s, i) => {
    for (const k of Object.keys(s.matrix)) close(restored[i].matrix[k], s.matrix[k])
    for (const k of ['width', 'height']) close(restored[i].rect[k], s.rect[k])
  })
  const restoredStageSha256 = await capture()
  expect(restoredStageSha256).toBe(firstStageSha256)
  for (const s of [...before, ...changed, ...restored]) {
    expect(s.rect.width).toBeGreaterThan(20)
    expect(s.rect.height).toBeGreaterThan(20)
    expect(s.rect.x).toBeGreaterThanOrEqual(s.parent.x - 1)
    expect(s.rect.right).toBeLessThanOrEqual(s.parent.right + 1)
    expect(s.rect.y).toBeGreaterThanOrEqual(s.parent.y - 1)
    expect(s.rect.bottom).toBeLessThanOrEqual(s.parent.bottom + 1)
  }
  if (id === 'ByLdvNo') await frame.locator('#x').fill('-30')
  else if (id === 'KwgvEBz') await frame.locator('#z').fill('-100')
  else if (id === 'qEaXvLK') await frame.locator('#flatten').click()
  else await frame.locator('#angle').fill('0')
  return {
    concept: id,
    before,
    changed,
    restored,
    ...extra,
    firstStageSha256,
    changedStageSha256,
    restoredStageSha256,
    captureMetadata,
    relatedPracticeInput: true,
    originalCodeRecovered: false,
    originalMotionVerified: false,
  }
}
export async function verifyLegacy74ControlsV8({ root, stage, catalog }) {
  const plans = JSON.parse(await fs.readFile(path.join(root, sourceRoot, planName))).items,
    report = {
      checkedAt: new Date().toISOString(),
      validator: 'legacy74-source-specific-eighth-native-v1',
      validatorSourceSha256: hash(await fs.readFile(import.meta.filename)),
      referenceStatus: 'not-verified',
      visual: 'not-applicable',
      publication: 'not-published-awaiting-parent-common-gate',
      complete: false,
      metadataContracts: await auditOfflineControlsMetadata(stage, catalog, plans),
      items: [],
    }
  let origin
  for (const plan of plans) {
    const item = catalog[plan.slug]
    for (const file of plan.files) {
      const b = await fs.readFile(path.join(root, sourceRoot, plan.slug, file.path))
      expect(hash(b)).toBe(file.sha256)
      expect(b.length).toBe(file.bytes)
    }
    for (const file of item.hashes) {
      const b = await fs.readFile(path.join(stage, 'runtime', plan.slug, item.version, file.path))
      expect(hash(b)).toBe(file.sha256)
      expect(b.length).toBe(file.bytes)
    }
  }
  const server = createServer(async (q, r) => {
    try {
      if (!['GET', 'HEAD'].includes(q.method)) throw Error('METHOD')
      const u = new URL(q.url, origin)
      if (u.search) throw Error('QUERY')
      if (u.pathname.startsWith('/host/')) {
        const slug = u.pathname.slice(6),
          item = catalog[slug]
        if (!item) throw Error('HOST')
        r.setHeader('Content-Type', 'text/html')
        r.end(
          `<style>body{margin:0}iframe{width:100%;height:100vh;border:0;display:block}</style><iframe sandbox="allow-scripts" src="/runtime/${slug}/${item.version}/index.html"></iframe>`,
        )
        return
      }
      const [, , slug, version, ...parts] = u.pathname.split('/'),
        item = catalog[slug],
        name = '/' + parts.join('/')
      if (!item || item.version !== version || !item.files.includes(name)) throw Error('PATH')
      r.setHeader(
        'Content-Type',
        name.endsWith('.js')
          ? 'text/javascript'
          : name.endsWith('.css')
            ? 'text/css'
            : name.endsWith('.html')
              ? 'text/html'
              : 'text/plain',
      )
      r.setHeader(
        'Content-Security-Policy',
        internalPreviewPolicy(origin + `/runtime/${slug}/${version}/`, []),
      )
      r.setHeader('Access-Control-Allow-Origin', '*')
      const data = await fs.readFile(path.join(stage, u.pathname))
      r.end(q.method === 'HEAD' ? undefined : data)
    } catch {
      r.writeHead(404)
      r.end()
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  origin = 'http://127.0.0.1:' + server.address().port
  report.networkPolicy = {
    allowedOrigin: origin,
    allowedMethods: ['GET', 'HEAD'],
    allOtherNetworkBlocked: true,
  }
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
            page = await context.newPage(),
            row = {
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
              originalStatic: true,
              sourceOnlyActivity: false,
              proofBasis: plan.proofBasis,
              passed: false,
            }
          page.on('pageerror', (e) => errors.push(e.message))
          page.on('console', (m) => {
            if (m.type() === 'error') errors.push(m.text())
          })
          await context.route('**/*', (route) => {
            const q = route.request()
            if (new URL(q.url()).origin === origin && ['GET', 'HEAD'].includes(q.method()))
              return route.continue()
            blockedRequests.push({ url: q.url(), method: q.method() })
            return route.abort()
          })
          await context.routeWebSocket('**/*', (s) => {
            blockedRequests.push({ url: s.url(), method: 'WEBSOCKET' })
            s.close()
          })
          try {
            await page.goto(origin + '/host/' + plan.slug)
            const frame = page.frameLocator('iframe')
            await expect(frame.locator('header h1')).toBeVisible()
            const first = await page.locator('iframe').screenshot()
            row.firstCaptureSha256 = hash(first)
            row.observation = await semantic(
              frame,
              plan.penId,
              path.join(stage, 'evidence'),
              `${plan.slug}-${width}-${run}`,
            )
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
          } catch (e) {
            row.failure = e.message
          } finally {
            await context.close()
          }
          report.items.push(row)
          await fs.writeFile(
            path.join(stage, 'BEHAVIOR.json'),
            JSON.stringify(report, null, 2) + '\n',
          )
        }
  } finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
  }
  report.complete = report.items.length === plans.length * 4 && report.items.every((r) => r.passed)
  if (!report.complete) throw Object.assign(Error('EIGHTH_NATIVE_FAILED'), { report })
  await fs.writeFile(
    path.join(root, '../../docs/evidence', proofName),
    await format(JSON.stringify(report), { parser: 'json', printWidth: 100, endOfLine: 'lf' }),
  )
  return report
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve('apps/lab'),
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/visuals/eighth-stage')
  await fs.mkdir(stage, { recursive: true })
  if (process.argv.includes('author')) await authorLegacy74ControlsV8(root)
  const catalog = await prepareLegacy74ControlsV8({ root, stage })
  await fs.writeFile(path.join(stage, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
  const report = await verifyLegacy74ControlsV8({ root, stage, catalog })
  console.log(
    JSON.stringify({
      complete: report.complete,
      items: report.items.length,
      slugs: Object.keys(catalog),
    }),
  )
}
