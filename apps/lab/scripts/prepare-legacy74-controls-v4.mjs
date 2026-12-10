/* global document, window, getComputedStyle, console */
import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { fileURLToPath, URL } from 'node:url'
import { format, resolveConfig } from 'prettier'
import { chromium, expect } from '@playwright/test'
import { prepareLegacy74Controls } from './prepare-legacy74-controls.mjs'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'

const slug = 'pen-01m9csrr79v2v92qrwd21899b2'
const sourceRoot = 'content/legacy74-reconstructions'
const proofName = 'SELF_HOSTED_LEGACY74_CONTROLS_FOURTH_BEHAVIOR_2026-12-10.json'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const inputs = [
  ['email', '이메일', 'email', 'hello@example.test'],
  ['number', '숫자', 'number', '24'],
  ['password', '비밀번호', 'password', 'sample-secret'],
  ['search', '검색', 'search', '움직임'],
  ['tel', '전화번호', 'tel', '010-1234-5678'],
  ['text', '문자열', 'text', '샘플 문장'],
  ['url', '주소', 'url', 'https://example.test/'],
  ['color', '색상', 'color', '#6955a9'],
  ['date', '날짜', 'date', '2026-12-10'],
  ['datetime', '옛 datetime 입력', 'datetime', '2026-12-10 12:30'],
  ['local', '지역 날짜와 시간', 'datetime-local', '2026-12-10T12:30'],
  ['month', '월', 'month', '2026-12'],
  ['week', '주', 'week', '2026-W50'],
  ['time', '시각', 'time', '12:30'],
]
const defaults = { color: '#6955a9' }
const body = `<main><header><small>정적 재구성 예제 · 관련 입력 연습</small><h1>스물세 가지 HTML 입력과 상태 스타일</h1><p>확인한 23개 필드 구성을 새 문구와 스타일로 재제작했습니다. 외부 전송은 하지 않습니다.</p></header><section class="scene"><form novalidate><div class="fields">${inputs.map(([id, label, type]) => `<label class="field" for="f-${id}"><span>${label}</span><input id="f-${id}" data-field="${id}" type="${type}" ${type === 'color' ? `value="${defaults.color}"` : 'placeholder="값을 입력해보세요"'} ${type === 'email' || type === 'url' ? 'required' : ''}>${id === 'datetime' ? '<small>현재 브라우저에서는 일반 텍스트로 동작합니다.</small>' : ''}</label>`).join('')}<label class="field" for="f-select"><span>단일 선택</span><select id="f-select" data-field="select">${[1, 2, 3, 4, 5].map((n) => `<option value="${n}">선택 ${n}</option>`).join('')}</select></label><label class="field" for="f-multiple"><span>여러 항목 선택</span><select id="f-multiple" data-field="multiple" multiple>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}">항목 ${n}</option>`).join('')}</select></label><label class="field wide" for="f-notes"><span>긴 문장</span><textarea id="f-notes" data-field="notes" rows="3" placeholder="메모를 입력해보세요"></textarea></label><label class="field wide" for="f-file"><span>로컬 파일 선택</span><input id="f-file" data-field="file" type="file"><small>선택한 파일을 읽거나 업로드하지 않습니다.</small></label><fieldset class="wide"><legend>라디오 그룹</legend>${[1, 2, 3].map((n) => `<label class="choice"><input data-field="radio${n}" type="radio" name="example-radio" value="${n}" ${n === 1 ? 'checked' : ''} ${n === 3 ? 'disabled' : ''}><span>옵션 ${n}${n === 3 ? ' · 비활성' : ''}</span></label>`).join('')}</fieldset><fieldset class="wide"><legend>독립 체크박스</legend>${[1, 2].map((n) => `<label class="choice"><input data-field="check${n}" type="checkbox"><span>선택 항목 ${n}</span></label>`).join('')}</fieldset></div><div class="actions"><button type="button">일반 버튼</button><input type="button" value="Input 버튼"><input type="submit" value="제출 · 비활성" disabled><input type="reset" value="초기화"></div><p class="caption">원문 제출·리셋 버튼 구성은 표시하되 제출은 비활성화했습니다. 초기화는 이 폼의 값만 되돌립니다. 입력과 포커스·선택·오류·비활성 상태 스타일을 비교해보세요.</p></form></section><footer>독립 제작: Kwak Motion Lab · MIT<br>원본의 폼 구성만 참고해 새 스타일로 제작했습니다. 원본 화면과의 동일성은 확인하지 않았습니다.<br><a href="https://codepen.io/editor/chriscoyier/pen/0198772a-a759-7dc4-b8fc-1dfdbed39fdb" target="_blank" rel="noopener noreferrer">원본 CodePen</a></footer></main>`
const css = `*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Arial,'Malgun Gothic',sans-serif;color:#24364a;background:#f1f4fa}body{padding:clamp(16px,4vw,36px)}main{max-width:900px;margin:auto}header{margin-bottom:24px}header small{color:#6955a9}h1{font-size:clamp(25px,4vw,36px);line-height:1.35;word-break:keep-all;overflow-wrap:anywhere}p{line-height:1.7}.scene{padding:clamp(16px,4vw,28px);border:1px solid #d6dfeb;border-radius:20px;background:white}.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.field{display:flex;flex-direction:column;gap:8px;min-width:0}.field>span,legend{font-size:14px;font-weight:700}.field small,.caption{font-size:12px;color:#63758b;line-height:1.6}.wide{grid-column:1/-1}input,select,textarea,button{font:inherit;color:inherit}input:not([type=radio],[type=checkbox]),select,textarea{max-width:100%;width:100%;min-width:0;padding:11px 12px;border:1px solid #b8c5d8;border-radius:8px;background:#fafbfd;transition:border-color .15s,background .15s,box-shadow .15s}input[type=color]{height:48px;padding:4px}input[type=file]{font-size:13px}select[multiple]{min-height:140px}input:focus,select:focus,textarea:focus,button:focus{outline:3px solid #d49c51;outline-offset:3px;background:#fffaf0}input:invalid:not(:placeholder-shown){border-color:#ad3345;background:#fff0f3}fieldset{margin:0;padding:18px;border:1px solid #cad5e4;border-radius:10px}.choice{display:flex;gap:10px;align-items:center;padding:12px;border:1px solid transparent;border-radius:8px;margin:6px 0}.choice:has(:checked){background:#eee9fa;border-color:#8d7ab8}.choice:has(:disabled){color:#8d98a7;background:#f1f3f6}.choice input{width:18px;height:18px;accent-color:#6955a9}.actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:24px}.actions input,.actions button{width:auto;min-height:44px;padding:10px 15px;border:1px solid #a9b8ce;border-radius:8px;background:#edf1f8;cursor:pointer}.actions :disabled{opacity:.45;cursor:not-allowed}footer{font-size:12px;line-height:1.8;margin-top:24px;color:#62748a}footer a{color:#6955a9}@media(max-width:580px){.fields{grid-template-columns:1fr}.wide{grid-column:auto}}`
const js = `/* global document */
document.querySelector('form').addEventListener('submit',event=>event.preventDefault());`

export async function authorLegacy74ControlsV4(root) {
  const inventory = JSON.parse(
    await fs.readFile(path.join(root, '.wrangler/conversion-74-2026-12-10/inventory.json'), 'utf8'),
  )
  const item =
    inventory.items?.find((x) => x.slug === slug) ?? inventory.find?.((x) => x.slug === slug)
  if (!item) throw new Error('MISSING_SOURCE_ITEM')
  const directory = path.join(root, sourceRoot, slug)
  await fs.mkdir(directory, { recursive: true })
  const files = []
  for (const [name, text, parser] of [
    [
      'index.html',
      `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HTML 입력과 상태 스타일</title><link rel="stylesheet" href="main.css"></head><body>${body}<script src="main.js"></script></body></html>`,
      'html',
    ],
    ['main.css', css, 'css'],
    ['main.js', js, 'babel'],
  ]) {
    const bytes = Buffer.from(await format(text, { ...(await resolveConfig(directory)), parser }))
    await fs.writeFile(path.join(directory, name), bytes)
    files.push({ path: `/${name}`, sha256: hash(bytes), bytes: bytes.length })
  }
  const referencePath = path.join(
    root,
    '.wrangler/conversion-74-2026-12-10/cache/d5752e3a53857d3aabffd49b7b4be2e52dce641aa3d41ed16c325bbc91dbdde6.bin',
  )
  const plan = {
    slug,
    penId: item.externalId ?? item.penId,
    title: '스물세 가지 HTML 입력과 상태 스타일',
    kind: 'authored',
    author: 'Kwak Motion Lab',
    sourceCodeCopied: false,
    sourceCanonicalUrl: item.source.canonicalUrl,
    referenceCreator: item.source.creatorName,
    licenseCode: 'MIT',
    label: '재구성 예제',
    referenceStatus: 'not-verified',
    notice:
      '확인된 23개 HTML 폼 필드 구성을 새 문구·스타일로 재제작했습니다. 원본 CSS는 확보하지 못해 원본 화면과의 동일성은 확인하지 않았습니다. 제출은 비활성화하고 로컬 입력과 초기화만 제공합니다.',
    basis:
      '원문 HTML의 email/number/password/search/tel/text/url/color/date/datetime/datetime-local/month/week/time 14개와 select2·textarea·file·radio3·checkbox2의 23필드 및 button/input-button/submit/reset 4버튼 구성이 확인됩니다. 미확보 원문 CSS를 복사하지 않고 포커스·값·체크·오류·비활성 상태를 새 CSS로 표현합니다.',
    originalStatic: true,
    proofBasis: 'original-static-form-elements-with-direct-native-input-practice',
    sourceOnlyActivity: false,
    semanticCheck:
      'Actual 23-field types, all editable values and focus styles, selected/checked and invalid/disabled states, file selection without reading/upload, local reset; submit disabled; no allow-forms.',
    sourceMaterials: [
      {
        sourceUrl: 'https://0198772a-a759-7dc4-b8fc-1dfdbed39fdb.codepenusercontent.com/index.html',
        sourceSha256: hash(await fs.readFile(referencePath)),
        observedPenUrl: item.source.canonicalUrl,
        title: '원문 HTML 폼 구성',
        summary: '23개의 native 폼 필드와 네 가지 버튼 구성 확인. 원문 스타일은 미확보입니다.',
        referenceOnly: true,
      },
    ],
    legacy74ControlsV4: { behaviorKey: 'form', sourceRoot },
    files,
    sourceSignature: hash(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
  }
  await fs.writeFile(
    path.join(root, sourceRoot, 'FOURTH_PLAN.json'),
    JSON.stringify(
      {
        decision: 'D-080',
        items: [plan],
        held: [
          {
            slug: 'pen-01m9csba60ga8kynx2828017mt',
            reason: 'VIDEO_PINNED_ANIMATION_CSS_NOT_CACHED',
            basis:
              '실제 HTML은 영상 프레임에 연결된 행진·음악·141초 자막을 설명하지만 style/parade/captions CSS는 미확보입니다. 영상·음원 또는 경로를 임의 대체하지 않습니다.',
          },
        ],
      },
      null,
      2,
    ) + '\n',
  )
}
export async function prepareLegacy74ControlsV4({ root, stage }) {
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRoot, 'FOURTH_PLAN.json'), 'utf8'),
  ).items
  return prepareLegacy74Controls({ root, stage, plans })
}
export async function mergeLegacy74FourthFeatureProofs(base, root) {
  const extra = JSON.parse(
    await fs.readFile(path.join(root, '../../docs/evidence', proofName), 'utf8'),
  )
  if (
    !extra.complete ||
    extra.items.length !== 4 ||
    extra.items.some((x) => !x.passed) ||
    base.items.some((x) => x.slug === slug)
  )
    throw new Error('INVALID_FOURTH_FEATURE_PROOFS')
  return { ...base, items: [...base.items, ...extra.items] }
}

async function semantic(page, frame) {
  await expect(frame.locator('[data-field]')).toHaveCount(23)
  const observations = []
  for (const [id, , type, value] of inputs) {
    const input = frame.locator('#f-' + id)
    await input.focus()
    expect(await input.evaluate((el) => document.activeElement === el)).toBe(true)
    expect(await input.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid')
    if (type !== 'color') await input.fill(value)
    await expect(input).toHaveValue(value)
    observations.push({
      id,
      interaction:
        type === 'color' ? 'native-focus-and-current-value-read' : 'native-fill-and-focus',
      declaredType: type,
      browserType: await input.evaluate((el) => el.type),
      value: await input.inputValue(),
      focusOutline: await input.evaluate((el) => getComputedStyle(el).outlineWidth),
    })
  }
  const email = frame.locator('#f-email')
  await email.fill('incorrect')
  expect(await email.evaluate((el) => el.validity.valid)).toBe(false)
  await expect
    .poll(() => email.evaluate((el) => getComputedStyle(el).borderColor))
    .toBe('rgb(173, 51, 69)')
  await email.fill('hello@example.test')
  for (const [id, values] of [
    ['select', ['3']],
    ['multiple', ['2', '4']],
  ]) {
    const input = frame.locator('#f-' + id)
    await input.focus()
    await input.selectOption(values)
    expect(await input.evaluate((el) => [...el.selectedOptions].map((x) => x.value))).toEqual(
      values,
    )
    expect(await input.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid')
  }
  await frame.locator('#f-notes').fill('실제 텍스트 입력 연습')
  await expect(frame.locator('#f-notes')).toHaveValue('실제 텍스트 입력 연습')
  await frame.locator('#f-file').setInputFiles({
    name: 'sample.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('local fixture only'),
  })
  expect(await frame.locator('#f-file').evaluate((el) => el.files[0].name)).toBe('sample.txt')
  await frame.locator('[data-field=radio2]').check()
  await expect(frame.locator('[data-field=radio1]')).not.toBeChecked()
  await expect(frame.locator('[data-field=radio2]')).toBeChecked()
  await expect(frame.locator('[data-field=radio3]')).toBeDisabled()
  expect(
    await frame
      .locator('[data-field=radio2]')
      .locator('..')
      .evaluate((el) => getComputedStyle(el).backgroundColor),
  ).toBe('rgb(238, 233, 250)')
  for (const id of ['check1', 'check2']) {
    await frame.locator('[data-field=' + id + ']').check()
    await expect(frame.locator('[data-field=' + id + ']')).toBeChecked()
  }
  await expect(frame.locator('[type=submit]')).toBeDisabled()
  await expect(page.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts')
  const fieldStates = []
  for (const field of await frame.locator('[data-field]').all()) {
    const disabled = await field.isDisabled()
    if (!disabled) {
      await field.focus()
      expect(await field.evaluate((el) => document.activeElement === el)).toBe(true)
      expect(await field.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid')
    }
    fieldStates.push(
      await field.evaluate((el) => ({
        field: el.dataset.field,
        type: el.type,
        disabled: el.disabled,
        value: el.type === 'file' ? [...el.files].map((file) => file.name) : el.value,
        checked: ['radio', 'checkbox'].includes(el.type) ? el.checked : null,
        focused: document.activeElement === el,
        outline: getComputedStyle(el).outlineWidth,
      })),
    )
  }
  const sceneBefore = hash(await frame.locator('.scene').screenshot())
  await frame.locator('[type=reset]').click()
  await expect(email).toHaveValue('')
  await expect(frame.locator('[data-field=radio1]')).toBeChecked()
  await expect(frame.locator('[data-field=check1]')).not.toBeChecked()
  expect(await frame.locator('#f-file').evaluate((el) => el.files.length)).toBe(0)
  expect(await frame.locator('#f-multiple').evaluate((el) => el.selectedOptions.length)).toBe(0)
  await frame.locator('#f-text').fill('초기화 후 다시 입력')
  await frame.locator('[data-field=check1]').check()
  const sceneAfter = hash(await frame.locator('.scene').screenshot())
  expect(sceneBefore).not.toBe(sceneAfter)
  return {
    fieldCount: 23,
    inputObservations: observations,
    fieldStates,
    selectValues: ['3'],
    multipleValues: ['2', '4'],
    invalidEmailStyled: true,
    radioExclusive: true,
    disabledRadio: true,
    checkboxesIndependent: true,
    fileSelectedWithoutRead: true,
    resetRestoresDefaults: true,
    submissionDisabled: true,
    sceneBefore,
    sceneAfter,
  }
}

export async function verifyLegacy74ControlsV4({ root, stage, catalog }) {
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRoot, 'FOURTH_PLAN.json'), 'utf8'),
  ).items
  const report = {
    checkedAt: new Date().toISOString(),
    validator: 'legacy74-source-specific-fourth-native-v1',
    complete: false,
    referenceStatus: 'not-verified',
    visual: 'not-applicable',
    publication: 'not-published-awaiting-parent-common-gate',
    metadataContracts: await auditOfflineControlsMetadata(stage, catalog, plans),
    items: [],
  }
  const origin = 'http://127.0.0.1:5177'
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, origin)
      if (!['GET', 'HEAD'].includes(req.method)) throw new Error('method')
      if (url.pathname === '/host') {
        res.setHeader('content-type', 'text/html')
        res.end(
          `<iframe title="예제" sandbox="allow-scripts" style="border:0;width:100vw;height:100vh" src="/runtime/${slug}/${catalog[slug].version}/index.html"></iframe><style>html,body{margin:0;overflow:hidden}iframe{display:block}</style>`,
        )
        return
      }
      const prefix = `/runtime/${slug}/${catalog[slug].version}/`
      if (!url.pathname.startsWith(prefix)) throw new Error('path')
      const relative = url.pathname.slice(prefix.length)
      if (relative.includes('..') || relative.includes('%')) throw new Error('path')
      const data = await fs.readFile(
        path.join(stage, 'runtime', slug, catalog[slug].version, relative),
      )
      res.setHeader(
        'content-type',
        relative.endsWith('.html')
          ? 'text/html'
          : relative.endsWith('.css')
            ? 'text/css'
            : 'text/javascript',
      )
      res.setHeader('content-security-policy', internalPreviewPolicy(origin + prefix, []))
      res.end(data)
    } catch {
      res.statusCode = 404
      res.end('Not found')
    }
  })
  await new Promise((resolve) => server.listen(5177, '127.0.0.1', resolve))
  const browser = await chromium.launch({ headless: true })
  try {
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
          const r = route.request()
          if (new URL(r.url()).origin === origin && ['GET', 'HEAD'].includes(r.method()))
            return route.continue()
          blockedRequests.push({ url: r.url(), method: r.method() })
          return route.abort()
        })
        const row = {
          slug,
          version: catalog[slug].version,
          sourceSignature: plans[0].sourceSignature,
          artifactSha256: hash(JSON.stringify(catalog[slug].hashes)),
          sourceCheckedAt: report.checkedAt,
          width,
          height,
          run,
          sandbox: 'allow-scripts',
          check: plans[0].semanticCheck,
          originalStatic: true,
          proofBasis: plans[0].proofBasis,
          sourceOnlyActivity: false,
          errors,
          blockedRequests,
          passed: false,
        }
        try {
          await page.goto(origin + '/host')
          const frame = page.frameLocator('iframe')
          await expect(frame.locator('h1')).toBeVisible()
          const first = await page.locator('iframe').screenshot()
          row.firstCaptureSha256 = hash(first)
          row.observation = await semantic(page, frame)
          await page.waitForTimeout(180)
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
          await fs.mkdir(path.join(stage, 'evidence'), { recursive: true })
          for (const [name, bytes] of [
            ['first', first],
            ['after', after],
          ])
            await fs.writeFile(
              path.join(stage, 'evidence', `${slug}-${width}-${run}-${name}.png`),
              bytes,
            )
          row.passed = true
        } catch (error) {
          row.failure = error.message
        }
        report.items.push(row)
        await context.close()
      }
    report.complete =
      report.metadataContracts.every((x) => x.passed) &&
      report.items.length === 4 &&
      report.items.every((x) => x.passed)
    await fs.writeFile(path.join(stage, 'BEHAVIOR.json'), JSON.stringify(report, null, 2) + '\n')
    return report
  } finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve('apps/lab'),
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/controls/fourth-stage')
  if (process.argv.includes('author')) await authorLegacy74ControlsV4(root)
  const catalog = await prepareLegacy74ControlsV4({ root, stage })
  await fs.writeFile(path.join(stage, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
  if (process.argv.includes('verify')) {
    const r = await verifyLegacy74ControlsV4({ root, stage, catalog })
    console.log(
      JSON.stringify({
        complete: r.complete,
        rows: r.items.length,
        failures: r.items.filter((x) => !x.passed).map((x) => x.failure),
      }),
    )
    if (!r.complete) process.exitCode = 1
  }
}
