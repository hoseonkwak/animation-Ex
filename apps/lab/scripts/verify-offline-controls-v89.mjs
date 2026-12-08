/* global console, document, innerWidth, DOMMatrix, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { compileVue2StaticTemplates } from './repair-vue2-static-visuals.mjs'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5383)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V89_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v89-preview'),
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
  const $ = (s) => scope.locator(s)
  row.assertions = []
  await expect($('.card-wrap')).toHaveCount(4)
  const runtime = await $('body').evaluate(() => ({
    version: globalThis.Vue.version,
    compilerAvailable: typeof globalThis.Vue.compile === 'function',
  }))
  expect(runtime).toEqual({ version: '2.6.11', compilerAvailable: false })
  row.runtime = runtime
  const titles = ['Canyons', 'Beaches', 'Trees', 'Lakes']
  for (let i = 0; i < 4; i++) {
    const wrap = $('.card-wrap').nth(i),
      card = wrap.locator('.card'),
      bg = wrap.locator('.card-bg')
    await expect(wrap.locator('h1')).toHaveText(titles[i])
    await wrap.scrollIntoViewIfNeeded()
    const box = await wrap.boundingBox(),
      states = []
    for (const direction of [-1, 1]) {
      const x = Math.round(box.x + box.width * (direction < 0 ? 0.2 : 0.8)),
        y = Math.round(box.y + box.height * (direction < 0 ? 0.25 : 0.75))
      await page.mouse.move(x, y)
      await page.waitForTimeout(800)
      await expect(wrap.locator('p')).toHaveCSS('opacity', '1')
      const state = await wrap.evaluate((e) => {
        const vm = e.__vue__,
          m = new DOMMatrix(getComputedStyle(e.querySelector('.card-bg')).transform)
        return {
          width: vm.width,
          height: vm.height,
          mouseX: vm.mouseX,
          mouseY: vm.mouseY,
          mousePX: vm.mousePX,
          mousePY: vm.mousePY,
          bg: { x: m.e, y: m.f },
          card: getComputedStyle(e.querySelector('.card')).transform,
        }
      })
      expect(state.width).toBe(240)
      expect(state.height).toBe(320)
      expect(state.mouseX * direction).toBeGreaterThan(30)
      expect(state.bg.x * direction).toBeLessThan(-5)
      expect(state.bg.x).toBeCloseTo(state.mousePX * -40, 1)
      expect(state.bg.y).toBeCloseTo(state.mousePY * -40, 1)
      expect(state.card).toContain('matrix3d')
      states.push(state)
      await capture(page, row)
    }
    row.assertions.push({ card: i, title: titles[i], actualPointerStates: states })
    await page.mouse.move(2, 2)
    await expect.poll(() => wrap.evaluate((e) => e.__vue__.mouseX)).toBe(0)
    await expect(wrap.locator('p')).toHaveCSS('opacity', '0')
    await page.waitForTimeout(400)
    await expect(bg).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
    expect(await card.evaluate((e) => getComputedStyle(e).transform)).toBe(
      'matrix(1, 0, 0, 1, 0, 0)',
    )
    await capture(page, row)
  }
  await $('.card-wrap').first().scrollIntoViewIfNeeded()
  await $('.card-wrap').first().hover()
  await page.waitForTimeout(800)
  await capture(page, row)
  row.check =
    'original-Vue-component-four-slot-cards-static-template-compile-exact-input-output-runtime-only-no-eval-real-left-right-pointer30deg-bg40px-opposite-leave1000ms-reset-info-CSS-own-images'
}
async function verify(plan, run, viewport) {
  const item = catalog[plan.slug],
    page = await browser.newPage({ viewport }),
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
        g.documentWidth > viewport.width + 2 ||
        g.bodyWidth > viewport.width + 2 ||
        g.controls.some((b) => b.x < -2 || b.right > viewport.width + 2),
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
  await Promise.all([worker(), worker()])
  report.complete = true
  report.passed = report.items.filter((item) => item.passed).length
  await writeFile(
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V89' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V89:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
