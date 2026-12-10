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
const proofName = 'SELF_HOSTED_LEGACY74_CONTROLS_SEVENTH_BEHAVIOR_2026-12-10.json'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const shellCss = `*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Arial,'Malgun Gothic',sans-serif}body{padding:clamp(16px,4vw,36px);background:#eff3f7;color:#25384b}main{max-width:870px;margin:auto}header{margin-bottom:22px}header small{color:#6253aa;font-size:11px}h1{font-size:clamp(24px,4vw,36px);line-height:1.3;margin:9px 0;word-break:keep-all;overflow-wrap:anywhere}header p{font-size:13px;color:#5c7182;line-height:1.6;margin:6px 0}.scene{position:relative;padding:clamp(16px,4vw,28px);border:1px solid #d4dde6;border-radius:18px;background:white;overflow:hidden}p{line-height:1.7}button,input,textarea,select{font:inherit}button{cursor:pointer;border:1px solid #b3c2d2;border-radius:9px;padding:10px 14px;background:white;color:#263b50}button:hover{background:#e7edf7}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #e7a758;outline-offset:3px}.caption{font-size:12px;color:#5c7182}footer{font-size:12px;line-height:1.7;color:#687b8c;margin-top:22px}footer a{color:#5c4e99}svg{display:block;max-width:100%}`

const specs = {
  wavy: {
    slug: 'pen-01m9csbbsab56vav240dtpnm4v',
    title: '위상이 흐르는 두 색의 물결 착시',
    section: 'graphics',
    timedOnly: true,
    basis:
      '확보 HTML은 7행×36개의 선 252개를 배치하고 CSS는 두 선을 한 열로 묶은 18열의 위상을 -0.15초씩 이동시킵니다. 1초 왕복 회전·한 쌍의 반대 각도·행의 180도 반전·청록/자홍 띠가 핵심입니다. 새 코드에서는 원문 마지막 행이 360px 경계에 놓인 점을 보완해 380단위 판 안에 10단위 여백을 두어 7행 모두 보이게 제작했습니다. script.js404 및 외부 mouse/twitter helper는 복구하지 않았으며 CSS 자동 회전만 독립 재구성합니다.',
    html:
      '<section class="scene"><div class="waveboard" role="img" aria-label="7행 252개의 작은 선이 청록과 자홍 띠 위에서 회전하는 물결 착시"><div class="color-field"></div>' +
      Array.from(
        { length: 7 },
        (_, r) =>
          '<div class="wave-row" data-row="' +
          r +
          '">' +
          Array.from({ length: 36 }, (_, i) => {
            const col = Math.floor(i / 2),
              sign = i % 2 === 0 ? -1 : 1,
              flip = r % 2 === 0 ? 180 : 0
            return (
              '<span class="wave-mark" data-column="' +
              col +
              '" data-pair="' +
              (i % 2) +
              '" style="--x:' +
              ((19 + col * 20) / 380) * 100 +
              '%;--y:' +
              ((10 + r * 60) / 380) * 100 +
              '%;--begin:' +
              (flip + 45 * sign) +
              'deg;--end:' +
              (flip + 135 * sign) +
              'deg;--phase:' +
              -col * 0.15 +
              's"></span>'
            )
          }).join('') +
          '</div>',
      ).join('') +
      '</div><p class="caption">7행 · 18쌍의 열 · 총 252개의 선. 첫 줄부터 끝 줄까지 작은 선의 회전과 위상차를 관찰하세요. 마지막 행도 보이도록 새 여백을 추가했습니다. 원본 스크립트·외부 마우스 도구는 복구하지 않았습니다.</p></section>',
    css: '.scene{background:#090b12;overflow:visible}.waveboard{position:relative;width:min(380px,100%);aspect-ratio:1;margin:0 auto;background:#000}.color-field{position:absolute;inset:2.6315789474%;background-image:repeating-linear-gradient(to right,#000 0 8px,#0000 10px,#000 12px 20px),repeating-linear-gradient(to bottom,#00ffff 0 60px,#ff00ff 60px 120px);background-size:100% 100%;background-position:0 0}.wave-mark{position:absolute;left:var(--x);top:var(--y);width:.5263157895%;height:2.1052631579%;background:rgb(255 255 255 / 67%);transform-origin:50% 0;animation:paired-wave 1s ease-in-out var(--phase) infinite alternate}.scene .caption{color:#bbc7d8}.wave-row{display:contents}@keyframes paired-wave{from{transform:rotate(var(--begin))}to{transform:rotate(var(--end))}}@media(max-width:450px){.color-field{background-image:linear-gradient(90deg,#000 38%,#0000 50%,#000 62%),linear-gradient(#00ffff 50%,#ff00ff 50%);background-size:5.55555556% 100%,100% 33.33333333%}}',
    js: '// CSS runs the independent paired rotation; no external helper or unavailable script is used.',
    check:
      'Native elapsed time changes real CSS rotation and scene PNG; verify 7x36 lines,18 column pairs,1s alternate timing,-0.15s phase increments,paired opposite angles,row180 inversion,cyan/magenta banding,and complete last-row geometry. No original visual comparison claim.',
  },
}

export async function authorLegacy74ControlsV7(root) {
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
        title: '원문 CSS 선 회전/위상 근거',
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
      legacy74ControlsV7: { behaviorKey: key, suggestedSection: spec.section },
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
    path.join(root, sourceRoot, 'SEVENTH_PLAN.json'),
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

export async function prepareLegacy74ControlsV7({ root, stage }) {
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRoot, 'SEVENTH_PLAN.json'), 'utf8'),
  ).items
  return prepareLegacy74Controls({ root, stage, plans })
}

export async function mergeLegacy74SeventhFeatureProofs(base, root) {
  const additional = JSON.parse(
      await fs.readFile(path.join(root, '../../docs/evidence', proofName), 'utf8'),
    ),
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'SEVENTH_PLAN.json'), 'utf8'),
    ).items,
    newSlugs = new Set(plans.map((plan) => plan.slug)),
    oldSlugs = new Set(base.items.map((row) => row.slug))
  if (
    !base.complete ||
    !additional.complete ||
    additional.items.length !== plans.length * 4 ||
    additional.items.some((row) => oldSlugs.has(row.slug) || !newSlugs.has(row.slug))
  )
    throw Error('INVALID_LEGACY74_SEVENTH_FEATURE_PROOF')
  return { ...base, items: [...base.items, ...additional.items] }
}

async function semantic(page, frame) {
  await expect(frame.locator('.wave-row')).toHaveCount(7)
  await expect(frame.locator('.wave-mark')).toHaveCount(252)
  for (let i = 0; i < 7; i++)
    await expect(frame.locator('.wave-row').nth(i).locator('.wave-mark')).toHaveCount(36)
  const marks = frame.locator('.wave-mark')
  const definition = await marks.evaluateAll((es) =>
    es
      .slice(0, 4)
      .concat(es.slice(36, 38))
      .map((el) => {
        const st = getComputedStyle(el),
          a = el.getAnimations()[0]
        return {
          begin: st.getPropertyValue('--begin'),
          end: st.getPropertyValue('--end'),
          phase: st.getPropertyValue('--phase'),
          duration: a.effect.getTiming().duration,
          direction: a.effect.getTiming().direction,
          frames: a.effect.getKeyframes().map((k) => k.transform),
        }
      }),
  )
  expect(definition[0].begin.trim()).toBe('135deg')
  expect(definition[0].end.trim()).toBe('45deg')
  expect(definition[1].begin.trim()).toBe('225deg')
  expect(definition[1].end.trim()).toBe('315deg')
  expect(definition[2].phase.trim()).toBe('-0.15s')
  expect(definition[4].begin.trim()).toBe('-45deg')
  expect(definition.every((d) => d.duration === 1000 && d.direction === 'alternate')).toBe(true)
  const sample = () =>
    marks
      .first()
      .evaluate((el) => ({
        transform: getComputedStyle(el).transform,
        time: el.getAnimations()[0].currentTime,
        state: el.getAnimations()[0].playState,
      }))
  await page.waitForTimeout(140)
  const first = await sample(),
    a = hash(await frame.locator('.waveboard').screenshot())
  await page.waitForTimeout(330)
  const after = await sample(),
    b = hash(await frame.locator('.waveboard').screenshot())
  expect(after.time).toBeGreaterThan(first.time + 250)
  expect(after.transform).not.toBe(first.transform)
  expect(a).not.toBe(b)
  expect(after.state).toBe('running')
  const geometry = await frame.locator('.waveboard').evaluate((board) => {
    const b = board.getBoundingClientRect(),
      last = [...board.querySelectorAll('.wave-row')].at(-1)
    return {
      board: { x: b.x, y: b.y, width: b.width, height: b.height },
      lastRow: [...last.children].map((e) => {
        const r = e.getBoundingClientRect()
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
      }),
      background: getComputedStyle(board.querySelector('.color-field')).backgroundImage,
    }
  })
  expect(geometry.background).toContain('0, 255, 255')
  expect(geometry.background).toContain('255, 0, 255')
  expect(
    geometry.lastRow.every(
      (r) =>
        r.left >= geometry.board.x - 1 &&
        r.right <= geometry.board.x + geometry.board.width + 1 &&
        r.top >= geometry.board.y - 1 &&
        r.bottom <= geometry.board.y + geometry.board.height + 1,
    ),
  ).toBe(true)
  return {
    lineCount: 252,
    rows: 7,
    columns: 18,
    pairedOppositeAngles: true,
    row180Inversion: true,
    definition,
    first,
    after,
    geometry,
    firstStageSha256: a,
    afterStageSha256: b,
    lastRowMarginAdded: true,
    originalMissingScriptsNotRestored: true,
  }
}

export async function verifyLegacy74ControlsV7({ root, stage, catalog }) {
  const origin = 'http://127.0.0.1:5181',
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'SEVENTH_PLAN.json'), 'utf8'),
    ).items
  const report = {
    checkedAt: new Date().toISOString(),
    validator: 'legacy74-source-specific-seventh-native-v1',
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
  await new Promise((resolve) => server.listen(5181, '127.0.0.1', resolve))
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
            row.observation = await semantic(page, frame, plan.legacy74ControlsV7.behaviorKey)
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
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/controls/seventh-stage')
  if (process.argv.includes('author')) await authorLegacy74ControlsV7(root)
  const catalog = await prepareLegacy74ControlsV7({ root, stage })
  await fs.writeFile(
    path.join(stage, 'catalog.json'),
    JSON.stringify(catalog, null, 2) + String.fromCharCode(10),
  )
  if (process.argv.includes('verify')) {
    const report = await verifyLegacy74ControlsV7({ root, stage, catalog })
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
