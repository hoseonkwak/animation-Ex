/* global console, document, innerWidth, getComputedStyle, Vue */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { compileVue2StaticTemplates } from './repair-vue2-static-visuals.mjs'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5463)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V129_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v129-preview'),
  catalog = JSON.parse(await readFile(stage + '/catalog.json'))
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const report = {
  checkedAt: new Date().toISOString(),
  basis: plans.map((plan) => plan.basis).join(' | '),
  networkPolicy: {
    allowedOrigin: origin,
    allowedMethods: ['GET', 'HEAD'],
    allOtherNetworkBlocked: true,
  },
  metadataContracts: await auditOfflineControlsMetadata(stage, catalog, plans),
  complete: false,
  items: [],
}
const acquisition = JSON.parse(await readFile('docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json'))
report.artifactContracts = []
for (const plan of plans) {
  const item = catalog[plan.slug],
    source = acquisition.items.find((x) => x.slug === plan.slug)
  expect(hash(JSON.stringify(source.files.map(({ path, sha256 }) => ({ path, sha256 }))))).toBe(
    plan.sourceSignature,
  )
  for (const file of source.files)
    expect(
      hash(
        await readFile(
          'apps/lab/.wrangler/self-hosted-raw-pilot/' + plan.slug + '/files' + file.path,
        ),
      ),
    ).toBe(file.sha256)
  for (const file of item.hashes) {
    const bytes = await readFile(stage + '/runtime/' + plan.slug + '/' + item.version + file.path)
    expect(hash(bytes)).toBe(file.sha256)
    expect(bytes.byteLength).toBe(file.bytes)
  }
  report.artifactContracts.push({
    slug: plan.slug,
    sourceSignature: plan.sourceSignature,
    version: item.version,
    artifactSha256: hash(JSON.stringify(item.hashes)),
    rawFiles: source.files.length,
    packagedFiles: item.hashes.length,
    passed: true,
  })
}
report.staticVueCompilationContracts = []
for (const plan of plans) {
  const r = plan.offlineControlsRepairV65,
    c = r.offlineVueCompilationContract,
    baseCatalog = JSON.parse(
      await readFile('apps/lab/.wrangler/internal-preview-catalog/catalog.json'),
    ),
    base = baseCatalog[plan.slug]
  let html = await readFile(
    'apps/lab/.wrangler/internal-preview-catalog/runtime/' +
      plan.slug +
      '/' +
      base.version +
      '/index.html',
    'utf8',
  )
  expect(hash(html)).toBe(base.hashes.find((f) => f.path === '/index.html').sha256)
  expect(hash((await readFile('apps/lab/' + c.modulePath, 'utf8')).replaceAll('\r\n', '\n'))).toBe(
    c.moduleSha256,
  )
  expect(hash(await readFile('apps/lab/' + c.compilerPath))).toBe(c.binding.compilerSha256)
  expect(hash(await readFile('apps/lab/' + c.compilerLicensePath))).toBe(c.compilerLicenseSha256)
  expect(hash(await readFile('apps/lab/' + c.compilerNoticePath))).toBe(c.compilerNoticeSha256)
  for (const patch of r.exactMarkupRepairs.slice(0, -1)) {
    expect(html.split(patch.before)).toHaveLength(2)
    html = html.replace(patch.before, patch.after)
  }
  expect(hash(html)).toBe(c.inputHtmlSha256)
  const prior = globalThis.Function
  let output
  try {
    globalThis.Function = function () {
      throw Error('Dynamic compilation forbidden in static audit')
    }
    output = compileVue2StaticTemplates(html, c.compilePrefix, c.binding)
  } finally {
    globalThis.Function = prior
  }
  expect(output.observations).toEqual(c.observations)
  const code = [...output.html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].find((x) =>
    x[1].includes('rendered-js'),
  )[2]
  expect(hash(code)).toBe(c.compiledControllerSha256)
  expect(r.exactMarkupRepairs.at(-1).after).toBe(code)
  const staged = await readFile(
    stage + '/runtime/' + plan.slug + '/' + catalog[plan.slug].version + '/index.html',
    'utf8',
  )
  expect(staged).toContain(code)
  expect(staged).not.toContain(c.compilePrefix)
  report.staticVueCompilationContracts.push({
    ...c,
    physicallyBound: true,
    dynamicFunctionDisabledDuringCompile: true,
    passed: true,
  })
}
const browser = await chromium.launch()
async function geometry(page, row) {
  const scope = page.frameLocator('iframe'),
    selectors = plans.find((p) => p.slug === row.slug).offlineControlsRepairV65.geometrySelectors
  return await scope.locator('body').evaluate((body, selectors) => {
    const candidates = selectors.flatMap((selector) =>
      Array.from(document.querySelectorAll(selector)).map((el) => {
        const style = getComputedStyle(el),
          b = el.getBoundingClientRect()
        let effectiveOpacity = 1
        for (let cursor = el; cursor; cursor = cursor.parentElement)
          effectiveOpacity *= +getComputedStyle(cursor).opacity
        return {
          selector,
          display: style.display,
          visibility: style.visibility,
          opacity: style.opacity,
          effectiveOpacity,
          x: b.x,
          y: b.y,
          width: b.width,
          height: b.height,
          right: b.right,
          bottom: b.bottom,
        }
      }),
    )
    const visible = (b) =>
      b.width > 1 &&
      b.height > 1 &&
      b.display !== 'none' &&
      b.visibility !== 'hidden' &&
      b.effectiveOpacity > 0
    return {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: body.scrollWidth,
      viewport: innerWidth,
      controls: candidates.filter(visible),
      hiddenControls: candidates
        .filter((b) => !visible(b))
        .map((b) => ({
          ...b,
          reason: b.effectiveOpacity === 0 ? 'ancestor-opacity-zero' : 'no-visible-box',
        })),
    }
  }, selectors)
}

const capture = async (page, row) => {
  await page.waitForTimeout(320)
  row.afterCaptureSha256 = hash(await page.locator('iframe').screenshot())
  row.geometryCheckpoints ??= []
  row.geometryCheckpoints.push(await geometry(page, row))
}

async function behavior(scope, page, row) {
  const $ = (s) => scope.locator(s),
    buttons = $('.picker-button')
  row.assertions = []
  await expect(buttons).toHaveCount(5)
  async function state(label) {
    const v = await $('#gradient-map').evaluate((e) => {
      const vm = e.__vue__
      return {
        vue: Vue.version,
        compiler: typeof Vue.compile,
        background: e.style.background,
        code: vm.gradText,
        mouseDown: vm.mouseDown,
        isDrag: vm.isDrag,
        copyStatus: vm.copyStatus,
        showCode: vm.showCode,
        colors: vm.colors.map((c) => ({
          key: c.key,
          x: c.pos.x,
          y: c.pos.y,
          hex: c.colorInfo.hex,
          rgba: { ...c.colorInfo.rgba },
          isOpen: c.isOpen,
        })),
        buttons: [...e.querySelectorAll('.picker-button')].map((b) => {
          const r = b.getBoundingClientRect()
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
        }),
      }
    })
    expect(v.vue).toBe('2.6.11')
    expect(v.compiler).toBe('undefined')
    expect((v.background.match(/radial-gradient/g) || []).length).toBe(5)
    expect((v.code.match(/radial-gradient/g) || []).length).toBe(5)
    for (const c of v.colors) expect(v.code).toContain(c.x + '% ' + c.y + '%')
    row.assertions.push({ label, ...v })
    await capture(page, row)
    return v
  }
  let touch
  if (row.width < 700) touch = await page.context().newCDPSession(page)
  const send = async (type, x, y) =>
    touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 2, radiusY: 2, force: 1 }],
    })
  async function drag(i, x, y) {
    const b = await buttons.nth(i).boundingBox(),
      sx = b.x + b.width / 2,
      sy = b.y + b.height / 2
    if (touch) {
      await send('touchStart', sx, sy)
      await page.waitForTimeout(130)
      for (let n = 1; n <= 8; n++) {
        await send('touchMove', sx + ((x - sx) * n) / 8, sy + ((y - sy) * n) / 8)
        await page.waitForTimeout(20)
      }
      await send('touchEnd', x, y)
    } else {
      await page.mouse.move(sx, sy)
      await page.mouse.down()
      await page.waitForTimeout(130)
      await page.mouse.move(x, y, { steps: 8 })
      await page.mouse.up()
    }
    await page.waitForTimeout(80)
    const v = await state('native ' + (touch ? 'touch' : 'mouse') + ' drag point' + i)
    expect(v.mouseDown).toBe(false)
    expect(v.isDrag).toBe(false)
    expect(
      Math.abs(
        v.colors[i].x - Math.round((Math.max(15, Math.min(row.width - 15, x)) / row.width) * 100),
      ),
    ).toBeLessThanOrEqual(1)
    expect(
      Math.abs(
        v.colors[i].y - Math.round((Math.max(15, Math.min(row.height - 15, y)) / row.height) * 100),
      ),
    ).toBeLessThanOrEqual(1)
    expect(Math.abs(v.buttons[i].x - Math.max(15, Math.min(row.width - 15, x)))).toBeLessThan(2)
    expect(Math.abs(v.buttons[i].y - Math.max(15, Math.min(row.height - 15, y)))).toBeLessThan(2)
  }
  const first = await state('original5initialradiallayers')
  const iframeBox = await page.locator('iframe').boundingBox(),
    roi = {
      x: iframeBox.x + row.width * 0.4,
      y: iframeBox.y + row.height * 0.2,
      width: 60,
      height: 60,
    }
  const initialROI = hash(await page.screenshot({ clip: roi }))
  for (const [i, x, y] of [
    [0, 0.25, 0.3],
    [1, 0.65, 0.25],
    [2, 0.75, 0.55],
    [3, 0.3, 0.75],
    [4, 0.65, 0.8],
  ])
    await drag(i, row.width * x, row.height * y)
  await drag(0, 0, 0)
  const changedROI = hash(await page.screenshot({ clip: roi }))
  expect(changedROI).not.toBe(initialROI)
  row.sourceGradientPixelHashes = {
    roi,
    excludesControlsAndInitialInstruction: true,
    first: initialROI,
    afterReal5Drags: changedROI,
  }
  await buttons.nth(0).press('Enter')
  const panel = $('.vue-color__chrome')
  await expect(panel).toBeVisible()
  const inputs = panel.locator('input')
  await inputs.nth(0).fill('#ff0000')
  await inputs.nth(0).press('Tab')
  await expect
    .poll(async () => {
      const v = await $('#gradient-map').evaluate((e) => e.__vue__.colors[0].colorInfo.rgba)
      return [v.r, v.g, v.b]
    })
    .toEqual([255, 0, 0])
  await panel.locator('.vue-color__chrome__toggle-btn').click()
  await expect(inputs.nth(4)).toBeVisible()
  await inputs.nth(4).fill('0.4')
  await inputs.nth(4).press('Tab')
  await expect
    .poll(() => $('#gradient-map').evaluate((e) => e.__vue__.colors[0].colorInfo.rgba.a))
    .toBe(0.4)
  await state('native originalChrome hex RGB and alpha update source background and CSS')
  await buttons.nth(0).press(' ')
  await expect(panel).toHaveCount(0)
  const toggle = $('.code-toggle')
  await toggle.press('Enter')
  await expect($('#gradCode')).toBeVisible()
  const beforeCode = await $('#gradCode').inputValue()
  expect(beforeCode).toContain('rgba(255,0,0,0.4)')
  await $('#gradCode').click()
  await expect($('.copyMessage')).toBeVisible()
  const status = await $('.copyMessage').textContent()
  expect(status.includes('복사')).toBe(true)
  row.clipboardFeedback = { status, actualSystemClipboardVerified: false }
  await toggle.press(' ')
  await expect($('#gradCode')).toBeHidden()
  await page.setViewportSize({ width: row.width + 80, height: row.height })
  await state('native resize preserves normalized5gradient positions')
  await page.setViewportSize({ width: row.width, height: row.height })
  await buttons.nth(4).press('Enter')
  await expect(panel).toBeVisible()
  await state('final native anothercolorpoint opens afterdrag resize')
  expect(first.colors).toHaveLength(5)
  row.check =
    'originalVue5radialgradient-editablepoints-native' +
    (touch ? 'CDPtouch' : 'mouse') +
    '-five-drags-realCSSgradientROIchange-cornerclamp15px-pointercapture-releaseclearsstate-originalChrome-nativehexRGB-alpha-edit-deepwatch-codeexact5layers-codepanel-EnterSpace-toggle-clipboardtruthfulfallback-notSystemClipboardClaim-native-resize-statepreserved-runtimeonly-staticFunctiondisabledcompile-samevuecolor223-jQ222-noexternalrequests'
}

async function verify(plan, run, viewport) {
  const item = catalog[plan.slug],
    page = await browser.newPage({ viewport, hasTouch: viewport.width < 700 }),
    row = {
      slug: plan.slug,
      version: item.version,
      sourceSignature: item.reconstruction.sourceSignature,
      artifactSha256: hash(JSON.stringify(item.hashes)),
      ...viewport,
      run,
      pointerDevice: 'mouse',
      errors: [],
      blockedRequests: [],
      passed: false,
    }
  page.setDefaultTimeout(6000)
  page.on('pageerror', (error) => row.errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') row.errors.push(message.text())
  })
  page.on('response', (response) => {
    if (response.url().endsWith('/index.html'))
      row.contentSecurityPolicy = response.headers()['content-security-policy']
    if (response.status() >= 400)
      row.errors.push('HTTP_' + response.status() + ': ' + response.url())
  })
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (
      url.protocol === 'data:' ||
      (url.origin === origin && ['GET', 'HEAD'].includes(route.request().method()))
    )
      return route.continue()
    row.blockedRequests.push(url.href)
    return route.abort()
  })
  try {
    await page.goto(origin + '/__verify__')
    const url = origin + `/runtime/${plan.slug}/${item.version}/index.html`
    await page.locator('iframe').evaluate((element, url) => (element.src = url), url)
    const frame = await (await page.locator('iframe').elementHandle()).contentFrame()
    await frame.waitForURL(url, { waitUntil: 'load' })
    const scope = page.frameLocator('iframe')
    row.sandbox = await page.locator('iframe').getAttribute('sandbox')
    row.firstCaptureSha256 = hash(await page.locator('iframe').screenshot())
    row.geometryBefore = await geometry(page, row)
    await behavior(scope, page, row)
    row.afterCaptureSha256 ??= hash(await page.locator('iframe').screenshot())
    row.surface = await scope.locator('body').evaluate((body) => ({
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: body.scrollWidth,
      viewport: innerWidth,
      bodyOverflowX: getComputedStyle(body).overflowX,
      htmlOverflowX: getComputedStyle(document.documentElement).overflowX,
    }))
    row.geometry = await geometry(page, row)
    const geometries = [row.geometryBefore, ...(row.geometryCheckpoints ?? []), row.geometry]
    row.overflow = geometries.some(
      (g) =>
        g.documentWidth > g.viewport + 2 ||
        g.bodyWidth > g.viewport + 2 ||
        g.controls.some((b) => b.x < -2 || b.right > g.viewport + 2),
    )
    row.passed =
      row.sandbox === 'allow-scripts' &&
      !row.errors.length &&
      !row.blockedRequests.length &&
      !row.overflow &&
      !!row.contentSecurityPolicy &&
      !row.contentSecurityPolicy.includes("'unsafe-eval'") &&
      row.firstCaptureSha256 !== row.afterCaptureSha256
  } catch (error) {
    row.failureCode = error.message.split('\n').slice(0, 6).join(' ')
  } finally {
    await page.close()
  }
  report.items.push(row)
  console.log(
    plan.slug,
    run,
    viewport.width,
    row.passed ? 'PASS' : 'FAIL',
    row.failureCode ?? '',
    row.errors[0] ?? '',
  )
}
try {
  const tasks = []
  for (let run = 1; run <= 2; run++)
    for (const plan of plans)
      for (const viewport of [
        { width: 1280, height: 800 },
        { width: 390, height: 844 },
      ])
        tasks.push({ plan, run, viewport })
  let cursor = 0
  const worker = async () => {
    while (cursor < tasks.length) {
      const task = tasks[cursor++]
      await verify(task.plan, task.run, task.viewport)
    }
  }
  await Promise.all([worker()])
  report.complete = true
  report.passed = report.items.filter((item) => item.passed).length
  await writeFile(
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V129' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V129:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
