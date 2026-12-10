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
const proofName = 'SELF_HOSTED_LEGACY74_CONTROLS_FIFTH_BEHAVIOR_2026-12-10.json'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const shellCss = `*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Arial,'Malgun Gothic',sans-serif}body{padding:clamp(16px,4vw,36px);background:#eff3f7;color:#25384b}main{max-width:870px;margin:auto}header{margin-bottom:22px}header small{color:#6253aa;font-size:11px}h1{font-size:clamp(24px,4vw,36px);line-height:1.3;margin:9px 0;word-break:keep-all;overflow-wrap:anywhere}header p{font-size:13px;color:#5c7182;line-height:1.6;margin:6px 0}.scene{position:relative;padding:clamp(16px,4vw,28px);border:1px solid #d4dde6;border-radius:18px;background:white;overflow:hidden}p{line-height:1.7}button,input,textarea,select{font:inherit}button{cursor:pointer;border:1px solid #b3c2d2;border-radius:9px;padding:10px 14px;background:white;color:#263b50}button:hover{background:#e7edf7}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #e7a758;outline-offset:3px}.caption{font-size:12px;color:#5c7182}footer{font-size:12px;line-height:1.7;color:#687b8c;margin-top:22px}footer a{color:#5c4e99}svg{display:block;max-width:100%}`

const specs = {
  parade: {
    slug: 'pen-01m9csba60ga8kynx2828017mt',
    title: '묘지에서 출발하는 CSS 해골 행진',
    section: 'background',
    basis:
      '확보된 HTML/CSS는 start 체크박스가 행진을 시작하고 captions-off가 자막만 숨기며, SVG 해골의 translate 경로·scale 접근·팔과 다리 춤을 CSS keyframes로 움직임을 확인시킵니다. 새 SVG 묘지/해골과 새 12초 루프로 핵심 행진을 독립 제작합니다. 원문 141초 영상 좌표·음악·영상·가사는 가져오거나 재생하지 않습니다.',
    html: '<section class="scene parade-scene"><div class="switches"><label><input id="parade-start" type="checkbox">행진 시작</label><label><input id="captions-off" type="checkbox">자막 숨기기</label></div><div class="stage" role="img" aria-label="새 SVG 묘지를 지나는 해골 행진"><svg class="cemetery" viewBox="0 0 800 450" aria-hidden="true"><defs><radialGradient id="sky"><stop stop-color="#4c5879"/><stop offset="1" stop-color="#151b2a"/></radialGradient></defs><path fill="url(#sky)" d="M0 0h800v450H0z"/><circle cx="650" cy="68" r="38" fill="#e6e2c5"/><path d="M0 300Q200 240 400 300T800 290V450H0z" fill="#273c3f"/><path d="m372 280 55 0 185 170H175z" fill="#536163"/><g fill="#8d9996" stroke="#283c3d" stroke-width="8"><path d="M330 280V160l70-40 70 40v120z"/><path d="M60 315V220q0-38 38-38t38 38v95z"/><path d="M656 315V220q0-38 38-38t38 38v95z"/></g><path d="M380 280v-66a20 20 0 0 1 40 0v66z" fill="#0d131e"/><path d="M400 145v38m-15-19h30M97 205v39m-14-20h28M695 205v39m-14-20h28" stroke="#344348" stroke-width="7"/></svg><div class="marchers"><div class="track west" style="--delay:0s"><div class="figure"><svg viewBox="0 0 80 140" aria-hidden="true"><g class="dancer"><g fill="#e9e8da" stroke="#384254" stroke-width="2"><ellipse cx="40" cy="24" rx="19" ry="22"/><path d="M31 42h18v12H31z"/><path d="M39 55h3v39h-3z"/><path d="M21 58q19-12 38 0M23 68q17-10 34 0M26 79q14-8 28 0" fill="none" stroke="#e9e8da" stroke-width="6"/></g><g fill="#384254"><ellipse cx="33" cy="23" rx="5" ry="7"/><ellipse cx="48" cy="23" rx="5" ry="7"/><path d="m40 28-3 7h6z"/><path d="M31 40h18v3H31z"/></g><g fill="none" stroke="#e9e8da" stroke-width="7" stroke-linecap="round"><path class="arm left" d="M24 57 11 76 17 86"/><path class="arm right" d="M55 57 68 76 62 86"/><path class="leg left" d="M36 91 25 112 20 132"/><path class="leg right" d="M45 91 55 112 60 132"/></g></g></svg></div></div><div class="track east" style="--delay:1.3s"><div class="figure"><svg viewBox="0 0 80 140" aria-hidden="true"><g class="dancer"><g fill="#e9e8da" stroke="#384254" stroke-width="2"><ellipse cx="40" cy="24" rx="19" ry="22"/><path d="M31 42h18v12H31z"/><path d="M39 55h3v39h-3z"/><path d="M21 58q19-12 38 0M23 68q17-10 34 0M26 79q14-8 28 0" fill="none" stroke="#e9e8da" stroke-width="6"/></g><g fill="#384254"><ellipse cx="33" cy="23" rx="5" ry="7"/><ellipse cx="48" cy="23" rx="5" ry="7"/><path d="m40 28-3 7h6z"/><path d="M31 40h18v3H31z"/></g><g fill="none" stroke="#e9e8da" stroke-width="7" stroke-linecap="round"><path class="arm left" d="M24 57 11 76 17 86"/><path class="arm right" d="M55 57 68 76 62 86"/><path class="leg left" d="M36 91 25 112 20 132"/><path class="leg right" d="M45 91 55 112 60 132"/></g></g></svg></div></div><div class="track west" style="--delay:2.6s"><div class="figure"><svg viewBox="0 0 80 140" aria-hidden="true"><g class="dancer"><g fill="#e9e8da" stroke="#384254" stroke-width="2"><ellipse cx="40" cy="24" rx="19" ry="22"/><path d="M31 42h18v12H31z"/><path d="M39 55h3v39h-3z"/><path d="M21 58q19-12 38 0M23 68q17-10 34 0M26 79q14-8 28 0" fill="none" stroke="#e9e8da" stroke-width="6"/></g><g fill="#384254"><ellipse cx="33" cy="23" rx="5" ry="7"/><ellipse cx="48" cy="23" rx="5" ry="7"/><path d="m40 28-3 7h6z"/><path d="M31 40h18v3H31z"/></g><g fill="none" stroke="#e9e8da" stroke-width="7" stroke-linecap="round"><path class="arm left" d="M24 57 11 76 17 86"/><path class="arm right" d="M55 57 68 76 62 86"/><path class="leg left" d="M36 91 25 112 20 132"/><path class="leg right" d="M45 91 55 112 60 132"/></g></g></svg></div></div><div class="track east" style="--delay:3.9000000000000004s"><div class="figure"><svg viewBox="0 0 80 140" aria-hidden="true"><g class="dancer"><g fill="#e9e8da" stroke="#384254" stroke-width="2"><ellipse cx="40" cy="24" rx="19" ry="22"/><path d="M31 42h18v12H31z"/><path d="M39 55h3v39h-3z"/><path d="M21 58q19-12 38 0M23 68q17-10 34 0M26 79q14-8 28 0" fill="none" stroke="#e9e8da" stroke-width="6"/></g><g fill="#384254"><ellipse cx="33" cy="23" rx="5" ry="7"/><ellipse cx="48" cy="23" rx="5" ry="7"/><path d="m40 28-3 7h6z"/><path d="M31 40h18v3H31z"/></g><g fill="none" stroke="#e9e8da" stroke-width="7" stroke-linecap="round"><path class="arm left" d="M24 57 11 76 17 86"/><path class="arm right" d="M55 57 68 76 62 86"/><path class="leg left" d="M36 91 25 112 20 132"/><path class="leg right" d="M45 91 55 112 60 132"/></g></g></svg></div></div></div><div class="captions"><p class="cap a">문이 열리고 행진이 시작됩니다.</p><p class="cap b">한 걸음씩 다가와 양쪽으로 흩어집니다.</p><p class="cap c">다시 문으로 돌아가 다음 바퀴를 준비합니다.</p></div><div class="title-card">위의 ‘행진 시작’을 선택해보세요.</div></div><p class="caption">영상과 음원 없이 새 SVG와 CSS만 실행합니다. 원문의 영상 동기화나 음악을 재현하지 않았으며, 새 12초 루프입니다. 시작을 해제하고 다시 선택하면 처음부터 시작합니다.</p></section>',
    css: '.switches{display:flex;gap:18px;flex-wrap:wrap;margin-bottom:18px;font-size:14px}.switches label{display:flex;gap:8px;align-items:center;cursor:pointer}.switches input{width:18px;height:18px;accent-color:#6655a2}.stage{position:relative;aspect-ratio:16/9;overflow:hidden;border-radius:12px;background:#17222e}.cemetery{width:100%;height:100%;position:absolute}.marchers,.track{position:absolute;inset:0}.marchers{display:none}.parade-scene:has(#parade-start:checked) .marchers{display:block}.track{animation:exit-west 12s linear infinite;animation-delay:var(--delay);opacity:0}.track.east{animation-name:exit-east}.figure{position:absolute;width:12%;left:0;top:0;transform-origin:50% 100%;animation:approach 12s linear infinite;animation-delay:var(--delay)}.figure svg{width:100%;overflow:visible}.dancer{transform-origin:40px 80px;animation:sway .65s ease-in-out infinite alternate}.arm{transform-origin:40px 58px;animation:arms .65s ease-in-out infinite alternate}.arm.right{animation-direction:alternate-reverse}.leg{transform-origin:40px 94px;animation:legs .65s ease-in-out infinite alternate}.leg.right{animation-direction:alternate-reverse}.title-card{position:absolute;inset:0;display:grid;place-items:center;color:#eee9d5;font-size:clamp(13px,2.2vw,20px);background:#0f172a66}.parade-scene:has(#parade-start:checked) .title-card{display:none}.captions{display:none;position:absolute;bottom:10px;left:4%;right:4%;height:42px;text-align:center;color:white;font-size:clamp(10px,1.4vw,14px);pointer-events:none}.parade-scene:has(#parade-start:checked) .captions{display:block}.parade-scene:has(#captions-off:checked) .captions{visibility:hidden}.cap{position:absolute;bottom:0;left:0;right:0;margin:0;opacity:0;animation:caption 12s linear infinite;background:#14202dcc;padding:6px}.cap.b{animation-delay:4s}.cap.c{animation-delay:8s}@keyframes caption{0%,29%{opacity:1}33%,100%{opacity:0}}@keyframes exit-west{0%{translate:48% 53%;opacity:0}4%{opacity:1}28%{translate:44% 62%}58%{translate:28% 70%;opacity:1}82%,100%{translate:-16% 77%;opacity:0}}@keyframes exit-east{0%{translate:48% 53%;opacity:0}4%{opacity:1}28%{translate:50% 62%}58%{translate:72% 70%;opacity:1}82%,100%{translate:110% 77%;opacity:0}}@keyframes approach{from{scale:.28}60%,100%{scale:1.05}}@keyframes sway{from{rotate:-6deg}to{rotate:6deg}}@keyframes arms{from{rotate:-16deg}to{rotate:16deg}}@keyframes legs{from{rotate:-12deg}to{rotate:12deg}}',
    js: '// CSS-only reconstruction. No media, external data, timers, or audio.',
    check:
      'Native start checkbox starts actual independent CSS translation/growth/limb animation; timed track pose and stage PNG change; captions toggle affects caption visibility without resetting marching; uncheck/recheck restarts original CSS timeline. No original media playback claim.',
  },
}

export async function authorLegacy74ControlsV5(root) {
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
        row.contentType.startsWith('text/css'),
    )) {
      const bytes = await fs.readFile(
        path.join(base, 'controls/source-gap-fetch-2026-12-10', row.privateFile),
      )
      if (hash(bytes) !== row.sha256) throw Error('SOURCE_REFERENCE_SHA_MISMATCH')
      references.push({
        sourceUrl: row.url,
        sourceSha256: row.sha256,
        observedPenUrl: item.source.canonicalUrl,
        title: '원문 CSS 행진/자막 근거',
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
      legacy74ControlsV5: { behaviorKey: key, suggestedSection: spec.section },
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
    path.join(root, sourceRoot, 'FIFTH_PLAN.json'),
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

export async function prepareLegacy74ControlsV5({ root, stage }) {
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRoot, 'FIFTH_PLAN.json'), 'utf8'),
  ).items
  return prepareLegacy74Controls({ root, stage, plans })
}

export async function mergeLegacy74FifthFeatureProofs(base, root) {
  const additional = JSON.parse(
      await fs.readFile(path.join(root, '../../docs/evidence', proofName), 'utf8'),
    ),
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'FIFTH_PLAN.json'), 'utf8'),
    ).items,
    newSlugs = new Set(plans.map((plan) => plan.slug)),
    oldSlugs = new Set(base.items.map((row) => row.slug))
  if (
    !base.complete ||
    !additional.complete ||
    additional.items.length !== plans.length * 4 ||
    additional.items.some((row) => oldSlugs.has(row.slug) || !newSlugs.has(row.slug))
  )
    throw Error('INVALID_LEGACY74_FIFTH_FEATURE_PROOF')
  return { ...base, items: [...base.items, ...additional.items] }
}

async function semantic(page, frame) {
  const start = frame.locator('#parade-start'),
    track = frame.locator('.track').first(),
    caption = frame.locator('.captions')
  await expect(frame.locator('.title-card')).toBeVisible()
  await expect(frame.locator('.marchers')).toBeHidden()
  await start.check()
  await expect(frame.locator('.marchers')).toBeVisible()
  await expect(frame.locator('.title-card')).toBeHidden()
  await page.waitForTimeout(850)
  const first = await track.evaluate((el) => ({
      translate: getComputedStyle(el).translate,
      opacity: Number(getComputedStyle(el).opacity),
      time: el.getAnimations()[0].currentTime,
    })),
    firstPng = hash(await frame.locator('.stage').screenshot())
  expect(first.opacity).toBeGreaterThan(0.5)
  await page.waitForTimeout(1000)
  const second = await track.evaluate((el) => ({
      translate: getComputedStyle(el).translate,
      time: el.getAnimations()[0].currentTime,
    })),
    secondPng = hash(await frame.locator('.stage').screenshot())
  expect(second.time).toBeGreaterThan(first.time + 700)
  expect(second.translate).not.toBe(first.translate)
  expect(secondPng).not.toBe(firstPng)
  const dancers = await frame
    .locator('.dancer')
    .first()
    .evaluate((el) => ({
      running: el.getAnimations()[0].playState,
      frames: el
        .getAnimations()[0]
        .effect.getKeyframes()
        .map((f) => f.rotate),
    }))
  expect(dancers.running).toBe('running')
  expect(dancers.frames[0]).not.toBe(dancers.frames[1])
  await expect(caption).toBeVisible()
  await frame.locator('#captions-off').check()
  await expect(caption).toBeHidden()
  const during = await track.evaluate((el) => el.getAnimations()[0].currentTime)
  expect(during).toBeGreaterThan(second.time)
  await frame.locator('#captions-off').uncheck()
  await expect(caption).toBeVisible()
  await start.uncheck()
  await expect(frame.locator('.marchers')).toBeHidden()
  await start.check()
  await expect
    .poll(() => track.evaluate((el) => el.getAnimations()[0].currentTime))
    .toBeLessThan(700)
  await page.waitForTimeout(850)
  await expect(frame.locator('.marchers')).toBeVisible()
  expect(await frame.locator('audio,video,iframe').count()).toBe(0)
  return {
    nativeStart: true,
    actualTrack: first,
    advancedTrack: second,
    dancers,
    firstStageSha256: firstPng,
    afterStageSha256: secondPng,
    captionHideWithoutTimelineReset: true,
    restartResetsTimeline: true,
    originalMediaNotIncluded: true,
  }
}

export async function verifyLegacy74ControlsV5({ root, stage, catalog }) {
  const origin = 'http://127.0.0.1:5177',
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'FIFTH_PLAN.json'), 'utf8'),
    ).items
  const report = {
    checkedAt: new Date().toISOString(),
    validator: 'legacy74-source-specific-fifth-native-v1',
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
            row.observation = await semantic(page, frame, plan.legacy74ControlsV5.behaviorKey)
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
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/controls/fifth-stage')
  if (process.argv.includes('author')) await authorLegacy74ControlsV5(root)
  const catalog = await prepareLegacy74ControlsV5({ root, stage })
  await fs.writeFile(
    path.join(stage, 'catalog.json'),
    JSON.stringify(catalog, null, 2) + String.fromCharCode(10),
  )
  if (process.argv.includes('verify')) {
    const report = await verifyLegacy74ControlsV5({ root, stage, catalog })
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
