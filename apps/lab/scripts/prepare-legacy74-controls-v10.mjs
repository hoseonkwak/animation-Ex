/* global document, window, getComputedStyle */
import console from 'node:console'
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
  planName = 'TENTH_PLAN.json',
  proofName = 'SELF_HOSTED_LEGACY74_CONTROLS_TENTH_BEHAVIOR_2026-12-10.json'
const slug = 'pen-01m9csqy4r7fsmae7jv0c7t55w',
  canonical = 'https://codepen.io/editor/chriscoyier/pen/01a0491c-a395-70aa-94d1-3470ca6318fa',
  rawUrl = 'https://01a0491c-a395-70aa-94d1-3470ca6318fa.codepenusercontent.com/index.html',
  rawSha = '8f1055b9863d071a87359ed3a1ce27fcc92e89dd573697785dfcfeef13137040'
const initial = {
  title: '함께 만든 작은 변화',
  body: '한 달 동안 모은 아이디어를 한자리에 정리했습니다. 새로운 시도를 살펴보고, 다음 작업에 필요한 영감을 찾아보세요.',
  cta: '이번 소식 살펴보기',
}
const notice =
  '확보한 뉴스레터 HTML의 제목·본문·CTA 역할을 참고해 새 문구와 레이아웃으로 독립 제작했습니다. 원본 코드·Roboto 폰트·원본 레이아웃은 복원하지 않았으며 원본 화면과의 동일성은 검증하지 않았습니다. 문구 편집과 초기화는 새로 추가한 연습 기능입니다.'
const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>직접 고치는 반응형 메일 타이포그래피</title><link rel="stylesheet" href="main.css"></head><body><main><header><small>재구성 예제 · 문구 편집 연습 추가</small><h1>직접 고치는 반응형 메일</h1><p>제목·본문·버튼의 문구를 바꾸고 실제 메일의 줄바꿈과 크기를 비교하세요.</p></header><section class="scene"><div class="editors" aria-label="메일 문구 연습"><label>메일 제목<input id="title" type="text" maxlength="120" value="${initial.title}"></label><label>CTA 문구<input id="cta" type="text" maxlength="90" value="${initial.cta}"></label><label class="body-editor">본문<textarea id="body" rows="3" maxlength="600">${initial.body}</textarea></label><button id="reset" type="button">처음 문구로</button></div><article class="mail" aria-label="편집한 샘플 메일" id="mail-preview"><div class="masthead"><span class="mark" aria-hidden="true">M</span><span>모션 레터</span><small>이번 달의 기록</small></div><div class="mail-content"><div class="eyebrow">작은 시도에서 시작하는 이야기</div><h2>${initial.title}</h2><p class="copy">${initial.body}</p><div class="accent" aria-hidden="true"><i></i><i></i><i></i><i></i></div><a class="cta" href="#mail-preview">${initial.cta}</a></div><div class="mail-footer">이 화면은 문구와 반응형 배치를 연습하는 새 샘플입니다.</div></article><p class="caption">${notice}</p></section><footer>독립 제작: Kwak Motion Lab · MIT<br>참고 Pen: chriscoyier · 원본 코드 복사 없음 · 원본 비교 미확인<br><a href="${canonical}" target="_blank" rel="noreferrer noopener">원본 CodePen</a></footer></main><script src="main.js"></script></body></html>`
const css = `*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#25384a;background:#e9eef3}body{padding:clamp(14px,3vw,28px)}main{max-width:900px;margin:auto}header small{color:#696096;font-size:12px}h1{font-size:clamp(25px,4vw,35px);line-height:1.3;word-break:keep-all;margin:12px 0}header p,.caption,footer{font-size:12px;line-height:1.75;color:#657080}.scene{border:1px solid #d2dce6;border-radius:15px;background:#f5f7f9;padding:clamp(12px,3vw,24px)}.editors{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin-bottom:24px}.editors label{display:grid;gap:7px;font-size:12px;min-width:0}.body-editor{grid-column:1/-1}.editors input,.editors textarea{display:block;width:100%;min-width:0;font:inherit;color:#263d51;border:1px solid #bccbd6;background:white;border-radius:7px;padding:10px;resize:vertical}.editors button{justify-self:start;padding:9px 14px;background:white;border:1px solid #bccbd6;border-radius:7px;cursor:pointer;color:#344e68}input:focus-visible,textarea:focus-visible,button:focus-visible{outline:3px solid #7d91a9;outline-offset:2px}.mail{width:100%;max-width:580px;margin:auto;border:1px solid #d8e2e8;border-radius:12px;background:#fff;box-shadow:0 12px 35px #314b6520;overflow-wrap:anywhere}.masthead{display:flex;align-items:center;gap:10px;padding:20px 24px;border-bottom:1px solid #e1e8ed;font-size:13px;font-weight:700}.masthead small{margin-left:auto;color:#75828e;font-size:10px;font-weight:400}.mark{display:grid;place-items:center;background:#315d65;color:white;border-radius:8px;width:27px;height:27px;font-weight:800}.mail-content{padding:32px clamp(18px,5vw,36px) 36px}.eyebrow{font-size:11px;color:#648280;letter-spacing:.08em}.mail h2{font-size:clamp(26px,3vw,34px);line-height:1.4;letter-spacing:-.04em;margin:15px 0 18px;font-weight:750;word-break:keep-all;overflow-wrap:anywhere}.copy{white-space:pre-wrap;font-size:15px;line-height:1.9;color:#657482;margin:0 0 25px}.accent{height:70px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;align-items:end;margin:0 0 28px}.accent i{display:block;background:#cee0dc;border-radius:6px;height:45%}.accent i:nth-child(2){height:65%;background:#a8ccc3}.accent i:nth-child(3){height:80%;background:#75aaa0}.accent i:nth-child(4){height:100%;background:#386f66}.cta{display:inline-flex;align-items:center;justify-content:center;max-width:100%;background:#315f65;color:#fff;text-decoration:none;border-radius:7px;padding:12px 18px;font-size:13px;font-weight:650;line-height:1.5;white-space:normal;overflow-wrap:anywhere}.mail-footer{padding:17px 24px;border-top:1px solid #e1e8ed;color:#8a959f;font-size:10px;line-height:1.7}.caption{margin:24px 0 0}footer{margin-top:20px}footer a{color:#546b88}@media(max-width:440px){.editors{grid-template-columns:minmax(0,1fr)}.body-editor{grid-column:auto}.masthead{padding:16px}.masthead small{font-size:9px}.mail-content{padding-top:26px}.mail h2{font-size:26px}.mail-footer{padding:15px 18px}}`
const js = `const defaults=${JSON.stringify(initial)};const targets={title:document.querySelector('.mail h2'),body:document.querySelector('.copy'),cta:document.querySelector('.cta')};for(const id of Object.keys(targets)){document.getElementById(id).addEventListener('input',event=>targets[id].textContent=event.target.value)}function restore(){for(const id of Object.keys(targets)){document.getElementById(id).value=defaults[id];targets[id].textContent=defaults[id]}}document.querySelector('#reset').addEventListener('click',restore);restore()`
export async function authorLegacy74ControlsV10(root) {
  const acquisition = JSON.parse(
      await fs.readFile(
        path.join(
          root,
          '.wrangler/conversion-74-2026-12-10/controls/next-fonts-2026-12-10/roboto-promoted-acquisition-result.json',
        ),
      ),
    ),
    a = acquisition.artifact ?? acquisition,
    original = await fs.readFile(path.join(a.provenance.sourceDirectory, 'files/index.html'))
  if (hash(original) !== rawSha) throw Error('MAIL_REFERENCE_CHANGED')
  const directory = path.join(root, sourceRoot, slug)
  await fs.mkdir(directory, { recursive: true })
  const files = []
  for (const [name, content, parser] of [
    ['/index.html', html, 'html'],
    ['/main.css', css, 'css'],
    ['/main.js', '/* global document */\n' + js, 'babel'],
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
  const plan = {
    slug,
    penId: '01a0491c-a395-70aa-94d1-3470ca6318fa',
    title: '직접 고치는 반응형 메일 타이포그래피',
    kind: 'authored',
    author: 'Kwak Motion Lab',
    sourceCodeCopied: false,
    sourceCanonicalUrl: canonical,
    referenceCreator: 'chriscoyier',
    licenseCode: 'MIT',
    label: '재구성 예제',
    referenceStatus: 'not-verified',
    notice,
    basis:
      '확보한 뉴스레터 HTML에서 제목·본문·CTA라는 역할을 확인했습니다. 새 샘플 문구·system font·색·메일 배치로 독립 제작하고, 실제 제목/본문/CTA를 바꾸며 크기와 줄바꿈을 관찰하는 연습 입력 및 복귀를 추가했습니다. 원본 Roboto/원본 레이아웃 복구나 원본 비교 성공으로 집계하지 않습니다.',
    sourceMaterials: [
      {
        sourceUrl: rawUrl,
        sourceSha256: rawSha,
        observedPenUrl: canonical,
        title: '확보한 뉴스레터 HTML의 내용 역할 참고',
        summary:
          '제목·본문·CTA 역할만 참고. 원문 코드·Roboto·원본 레이아웃을 새 실행 패키지에 복사하지 않았습니다.',
        referenceOnly: true,
        serviceAssetReuse: false,
      },
    ],
    runtimeOrigins: [],
    legacy74ControlsV10: { behaviorKey: 'mail', suggestedSection: 'text' },
    originalStatic: true,
    proofBasis: 'new-responsive-newsletter-with-related-content-edit-practice',
    sourceOnlyActivity: false,
    semanticCheck:
      'Native title, body and CTA edits change the actual showcased mail text, line wrapping, target geometry and PNG; resetting returns exact mail geometry and target PNG. Two independent PC/mobile restarts, system fonts only and no original comparison claim.',
    files,
    sourceSignature: hash(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
  }
  await fs.writeFile(
    path.join(root, sourceRoot, planName),
    await format(JSON.stringify({ decision: 'D-080', items: [plan], holds: [] }), {
      parser: 'json',
      printWidth: 100,
      endOfLine: 'lf',
    }),
  )
  return [plan]
}
export async function prepareLegacy74ControlsV10({ root, stage }) {
  const plans = JSON.parse(await fs.readFile(path.join(root, sourceRoot, planName))).items
  return prepareLegacy74Controls({ root, stage, plans })
}
export async function mergeLegacy74TenthFeatureProofs(base, root) {
  const extra = JSON.parse(await fs.readFile(path.join(root, '../../docs/evidence', proofName))),
    plans = JSON.parse(await fs.readFile(path.join(root, sourceRoot, planName))).items
  if (
    !base.complete ||
    !extra.complete ||
    extra.items.length !== 4 ||
    extra.validatorSourceSha256 !== hash(await fs.readFile(import.meta.filename))
  )
    throw Error('INVALID_TENTH_PROOF')
  const keys = new Set()
  for (const row of extra.items) {
    const key = row.width + 'x' + row.height + ':' + row.run
    if (
      row.slug !== slug ||
      row.sourceSignature !== plans[0].sourceSignature ||
      !row.passed ||
      row.sourceOnlyActivity !== false ||
      base.items.some((r) => r.slug === slug) ||
      keys.has(key)
    )
      throw Error('TENTH_IDENTITY_FAILED')
    keys.add(key)
  }
  if (!['1280x800:1', '1280x800:2', '390x844:1', '390x844:2'].every((k) => keys.has(k)))
    throw Error('TENTH_RESTARTS_MISSING')
  return { ...base, items: [...base.items, ...extra.items] }
}
async function readMail(frame) {
  return frame.locator('.mail').evaluate((el) => {
    const rect = (e) => {
        const r = e.getBoundingClientRect()
        return {
          x: r.x,
          y: r.y,
          width: r.width,
          height: r.height,
          right: r.right,
          bottom: r.bottom,
        }
      },
      keys = {
        title: el.querySelector('h2'),
        body: el.querySelector('.copy'),
        cta: el.querySelector('.cta'),
      }
    return {
      mail: rect(el),
      viewport: window.innerWidth,
      fonts: getComputedStyle(el).fontFamily,
      targets: Object.fromEntries(
        Object.entries(keys).map(([k, e]) => [
          k,
          {
            text: e.textContent,
            rect: rect(e),
            font: getComputedStyle(e).fontFamily,
            fontSize: getComputedStyle(e).fontSize,
          },
        ]),
      ),
    }
  })
}
async function semantic(frame, id, captureDirectory, prefix) {
  if (id !== '01a0491c-a395-70aa-94d1-3470ca6318fa') throw Error('UNKNOWN_MAIL_SCOPE')
  const captureMetadata = [],
    capture = async (state) => {
      const bytes = await frame.locator('.mail').screenshot(),
        name = prefix + '-mail-' + state + '.png'
      await fs.mkdir(captureDirectory, { recursive: true })
      await fs.writeFile(path.join(captureDirectory, name), bytes)
      const sha256 = hash(bytes)
      captureMetadata.push({ name, sha256, bytes: bytes.length })
      return sha256
    },
    before = await readMail(frame),
    firstStageSha256 = await capture('before')
  expect(Object.fromEntries(Object.entries(before.targets).map(([k, v]) => [k, v.text]))).toEqual(
    initial,
  )
  expect(before.fonts).not.toContain('Roboto')
  const edits = {
    title: '작은 아이디어가 다음의 큰 변화를 만드는 순간을 함께 기록합니다',
    body: '이번 달의 새로운 작업들을 천천히 둘러보세요. 작은 메모와 실험에서 시작한 생각들이 실제 화면과 새로운 이야기로 이어졌습니다.\n이제 여러분의 제목과 문구를 넣어 메일의 줄바꿈과 간격이 어떻게 바뀌는지 직접 비교해보세요.',
    cta: '새로운 이야기와 작업을 자세히 살펴보기',
  }
  for (const [key, value] of Object.entries(edits)) await frame.locator('#' + key).fill(value)
  const changed = await readMail(frame),
    changedStageSha256 = await capture('changed')
  for (const [key, value] of Object.entries(edits)) expect(changed.targets[key].text).toBe(value)
  expect(changed.targets.title.rect.height).toBeGreaterThan(before.targets.title.rect.height + 10)
  expect(changed.targets.body.rect.height).toBeGreaterThan(before.targets.body.rect.height + 20)
  expect(changed.targets.cta.rect.width).toBeGreaterThan(before.targets.cta.rect.width + 10)
  expect(changedStageSha256).not.toBe(firstStageSha256)
  for (const state of [before, changed]) {
    expect(state.mail.width).toBeLessThanOrEqual(state.viewport)
    for (const target of Object.values(state.targets)) {
      expect(target.rect.width).toBeGreaterThan(20)
      expect(target.rect.height).toBeGreaterThan(15)
      expect(target.rect.x).toBeGreaterThanOrEqual(state.mail.x)
      expect(target.rect.right).toBeLessThanOrEqual(state.mail.right + 1)
    }
  }
  await frame.locator('#reset').click()
  const restored = await readMail(frame),
    restoredStageSha256 = await capture('restored')
  for (const key of Object.keys(initial)) {
    expect(restored.targets[key].text).toBe(initial[key])
    for (const dimension of ['width', 'height'])
      expect(
        Math.abs(restored.targets[key].rect[dimension] - before.targets[key].rect[dimension]),
      ).toBeLessThan(0.1)
  }
  expect(restoredStageSha256).toBe(firstStageSha256)
  await frame.locator('#title').fill('다음 이야기는 여러분의 문구로 채워보세요')
  return {
    before,
    changed,
    restored,
    firstStageSha256,
    changedStageSha256,
    restoredStageSha256,
    captureMetadata,
    relatedPracticeInput: true,
    originalCodeRecovered: false,
    originalMotionVerified: false,
    originalLayoutRecovered: false,
    systemFontsOnly: true,
  }
}
export async function verifyLegacy74ControlsV10({ root, stage, catalog }) {
  const plans = JSON.parse(await fs.readFile(path.join(root, sourceRoot, planName))).items,
    report = {
      checkedAt: new Date().toISOString(),
      validator: 'legacy74-source-specific-tenth-native-v1',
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
  if (!report.complete) throw Object.assign(Error('TENTH_NATIVE_FAILED'), { report })
  await fs.writeFile(
    path.join(root, '../../docs/evidence', proofName),
    await format(JSON.stringify(report), { parser: 'json', printWidth: 100, endOfLine: 'lf' }),
  )
  return report
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve('apps/lab'),
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/visuals/tenth-stage')
  await fs.mkdir(stage, { recursive: true })
  if (process.argv.includes('author')) await authorLegacy74ControlsV10(root)
  const catalog = await prepareLegacy74ControlsV10({ root, stage })
  await fs.writeFile(path.join(stage, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
  const report = await verifyLegacy74ControlsV10({ root, stage, catalog })
  console.log(
    JSON.stringify({
      complete: report.complete,
      items: report.items.length,
      slugs: Object.keys(catalog),
    }),
  )
}
