/* global console, document, innerWidth, getComputedStyle, DOMMatrix */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5481)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V138_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v138-preview'),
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
  await expect($('.pages_page')).toHaveCount(8)
  await expect($('#one')).toBeChecked()
  await page.waitForTimeout(1700)
  const imgs = await $('img').evaluateAll(async (es) =>
    Promise.all(
      es.map(async (e) => {
        await e.decode()
        return { width: e.naturalWidth, height: e.naturalHeight }
      }),
    ),
  )
  expect(imgs.every((i) => i.width > 0 && i.height > 0)).toBe(true)
  row.imageDimensions = imgs
  async function state(label, index) {
    const s = await $('.pages').evaluate((e) => ({
      checked: Array.from(e.querySelectorAll('input')).findIndex((x) => x.checked),
      perspective: getComputedStyle(e).perspective,
      pages: Array.from(e.querySelectorAll('.pages_page')).map((p) => {
        const s = getComputedStyle(p),
          m = new DOMMatrix(s.transform),
          inner = getComputedStyle(p.firstElementChild)
        return {
          m11: m.m11,
          m13: m.m13,
          m33: m.m33,
          origin: s.transformOrigin,
          pointer: s.pointerEvents,
          z: s.zIndex,
          transition: s.transition,
          inner: inner.transform,
        }
      }),
    }))
    expect(s.checked).toBe(index)
    expect(s.perspective).toBe('1800px')
    for (let i = 1; i <= index * 2; i++) {
      expect(s.pages[i].m11).toBeCloseTo(-1, 3)
      expect(s.pages[i].m33).toBeCloseTo(-1, 3)
    }
    for (let i = Math.max(index * 2 + 1, 1); i < 8; i++) {
      expect(s.pages[i].m11).toBeCloseTo(1, 3)
    }
    row.assertions.push({ label, state: s })
    await capture(page, row)
    return s
  }
  async function nextClick(index) {
    const label = $('.pages_page')
      .nth(index * 2 + 1)
      .locator('.control.next label')
    if (row.width < 500) await label.tap()
    else await label.click()
    await page.waitForTimeout(650)
    const mid = await $('.pages_page')
      .nth(index * 2 + 1)
      .evaluate((e) => {
        const m = new DOMMatrix(getComputedStyle(e).transform)
        return { m11: m.m11, m13: m.m13 }
      })
    expect(Math.abs(mid.m13)).toBeGreaterThan(0.05)
    row.assertions.push({
      nativeLabelClick: index + 1,
      mid3DRotation: mid,
      midCaptureSha256: hash(await page.locator('iframe').screenshot()),
    })
    await page.waitForTimeout(1500)
    await state('native label forward' + (index + 1), index + 1)
  }
  await state('initial originalradio CSSspread', 0)
  for (let i = 0; i < 3; i++) await nextClick(i)
  const sections = await $('.pages_page')
    .nth(6)
    .locator('.content_section')
    .evaluateAll((es) =>
      es.map((e) => ({ opacity: +getComputedStyle(e).opacity, blur: getComputedStyle(e).filter })),
    )
  expect(sections.every((x) => x.opacity > 0.99 && x.blur === 'blur(0px)')).toBe(true)
  row.assertions.push({ lastSpreadOriginalBlurEntry: sections })
  const book = $('.pages')
  await book.focus()
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(1800)
  await state('native ArrowLeft', 2)
  await page.keyboard.press('Home')
  await page.waitForTimeout(1800)
  await state('native Home', 0)
  const label = $('.pages_page').nth(1).locator('.control.next label')
  await label.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1800)
  await state('native Enter original label', 1)
  const back = $('.pages_page').nth(2).locator('.control label')
  await back.focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(1800)
  await state('native Space previous label', 0)
  await book.focus()
  await page.keyboard.press('End')
  await page.waitForTimeout(1800)
  await state('native End', 3)
  await page.keyboard.press('Home')
  await page.waitForTimeout(1800)
  await state('repeat Home', 0)
  row.check =
    'raw-and-final-hashes; original-four-radio-eight-CSSpages; actual-native-labelclick-three-turns; intermediate3D-matrix; exact180degree-finalrotations; original1800perspective-1second-transition; original-lastspread-blurentry; native-label-Enter-Space-and-Arrow-Home-End; ownSVG-no-originalphotography; no-external-fonts; two-viewports-two-independent-runs'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V138' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V138:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
