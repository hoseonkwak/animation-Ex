/* global console, document, innerWidth, getComputedStyle, DOMMatrix */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { mountBookStoreCarouselV132 } from './reconstruction-controls-bookstore-v132-runtime.mjs'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5469)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V132_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v132-preview'),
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
report.nativeRuntimeContracts = []
for (const plan of plans) {
  const c = plan.offlineControlsRepairV65.authoredRuntimeSource,
    bytes = await readFile('apps/lab/' + c.modulePath)
  expect(hash(bytes)).toBe(c.moduleSha256)
  expect(bytes.toString().includes('\r\n')).toBe(false)
  expect(hash(mountBookStoreCarouselV132.toString())).toBe(c.serializedFunctionSha256)
  const staged = await readFile(
    stage + '/runtime/' + plan.slug + '/' + catalog[plan.slug].version + '/index.html',
    'utf8',
  )
  expect(staged).toContain(mountBookStoreCarouselV132.toString())
  expect(staged).not.toContain('flickity.pkgd.js')
  expect(staged).not.toContain('flickity.css')
  report.nativeRuntimeContracts.push({ ...c, physicallyBound: true, passed: true })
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
    host = $('.native-book-carousel'),
    cells = host.locator('.book-cell'),
    previous = $('.native-book-prev'),
    next = $('.native-book-next')
  row.assertions = []
  await expect(cells).toHaveCount(5)
  const names = await cells.locator('.book-title').allTextContents()
  async function state(index, label) {
    await expect(host).toHaveAttribute('data-selected-index', String(index))
    await page.waitForTimeout(520)
    const v = await host.evaluate((e) => ({
      width: e.getBoundingClientRect().width,
      height: e.getBoundingClientRect().height,
      index: +e.dataset.selectedIndex,
      dragging: e.classList.contains('native-book-dragging'),
      cells: [...e.querySelectorAll('.book-cell')].map((c) => ({
        title: c.querySelector('.book-title').textContent,
        width: c.getBoundingClientRect().width,
        x: new DOMMatrix(getComputedStyle(c).transform).e,
        distance: +c.dataset.carouselDistance,
        current: c.getAttribute('aria-current'),
        image: c.querySelector('img').src,
      })),
      uniqueIds: [...e.querySelectorAll('[id]')].map((x) => x.id),
    }))
    expect(v.height).toBe(250)
    expect(v.cells.length).toBe(5)
    expect(new Set(v.uniqueIds).size).toBe(v.uniqueIds.length)
    expect(v.cells[index].title).toBe(names[index])
    expect(v.dragging).toBe(false)
    for (let n = 0; n < 5; n++) {
      const c = v.cells[n],
        d = (n - index + 5) % 5,
        normalized = d > 2 ? d - 5 : d
      expect(c.current).toBe(String(n === index))
      expect(c.distance).toBe(normalized)
      expect(Math.abs(c.x - (normalized * (c.width + 1) - c.width / 2))).toBeLessThan(0.05)
    }
    row.assertions.push({ label, ...v })
    await capture(page, row)
    return v
  }
  await state(0, 'initial independently-authored5cell wrap0 fromsourceoption')
  for (let i = 1; i <= 5; i++) {
    await next.click()
    await state(i % 5, 'native nextwrap step' + i)
  }
  await previous.press('Enter')
  await state(4, 'native previous wrap0to4')
  await host.press('Home')
  await state(0, 'native Home')
  await host.press('ArrowRight')
  await state(1, 'native ArrowRight')
  await host.press('ArrowLeft')
  await state(0, 'native ArrowLeft')
  let touch
  if (row.width < 700) touch = await page.context().newCDPSession(page)
  async function drag(delta, cancel = false) {
    const current = +(await host.getAttribute('data-selected-index')),
      b = await cells.nth(current).locator('.book-photo').boundingBox(),
      x = b.x + b.width * 0.5,
      y = b.y + b.height * 0.25
    const before = await cells
      .nth(current)
      .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e)
    if (touch) {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ id: 1, x, y, radiusX: 2, radiusY: 2, force: 1 }],
      })
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ id: 1, x: x + delta, y, radiusX: 2, radiusY: 2, force: 1 }],
      })
    } else {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + delta, y, { steps: 5 })
    }
    await page.waitForTimeout(60)
    const during = await cells
      .nth(current)
      .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e)
    expect(Math.abs(during - before - delta)).toBeLessThan(0.05)
    row.assertions.push({
      label: 'actualnative sourcecell follows pointer beforecommit',
      delta,
      before,
      during,
      cancel,
      input: touch ? 'CDPtouch' : 'mouse',
    })
    if (touch)
      await touch.send('Input.dispatchTouchEvent', {
        type: cancel ? 'touchCancel' : 'touchEnd',
        touchPoints: [],
      })
    else await page.mouse.up()
  }
  await drag(-39)
  await state(0, 'own39px belowthreshold actualsnapback notoriginalFlickityclaim')
  await drag(-60)
  await state(1, 'native actualdrag next')
  await drag(60)
  await state(0, 'native actualdrag reverse')
  if (touch) {
    await drag(-60, true)
    await state(0, 'native touchcancel actualreset noselectedchange')
  }
  const firstLabel = cells.nth(0).locator('.rating label').first(),
    id = await firstLabel.getAttribute('for'),
    input = $('#' + id)
  await firstLabel.click()
  await expect(input).toBeChecked()
  await firstLabel.press(' ')
  await expect(input).not.toBeChecked()
  await expect(firstLabel).toHaveAttribute('aria-checked', 'false')
  await cells.nth(0).locator('.book-photo').hover()
  await page.waitForTimeout(400)
  const scale = await cells
    .nth(0)
    .locator('.book-photo')
    .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)
  expect(scale).toBeGreaterThan(1.02)
  await page.setViewportSize({ width: row.width + 70, height: row.height })
  await state(0, 'native resize measuredresponsivecell40or60or80or100percent')
  await page.setViewportSize({ width: row.width, height: row.height })
  await next.press(' ')
  await state(1, 'native Space next')
  await host.press('End')
  await state(4, 'final native End lastbook')
  row.assetAudit = await $('body').evaluate(() =>
    [...document.images].map((i) => ({
      complete: i.complete,
      width: i.naturalWidth,
      height: i.naturalHeight,
      source: i.src.slice(0, 26),
      role: i.className,
    })),
  )
  expect(row.assetAudit.length).toBeGreaterThan(20)
  for (const i of row.assetAudit) {
    expect(i.complete).toBe(true)
    expect(i.width).toBeGreaterThan(0)
    expect(i.source.startsWith('data:image/svg+xml')).toBe(true)
  }
  row.check =
    'originalBookStoreHTMLCSS-five250px-responsivecells-wrapAround-option-licensedFlickityNOTmirrored-independentlyauthorednative5cellring-measuredwidthplus1gap-own40pxthreshold420mstransition-explicit-notoriginalphysics-native5nextwrap-prevEnter-HomeEndArrows-Space-next-native' +
    (touch ? 'CDPtouch-cancel' : 'mouse') +
    'drag39snapback60nextreverse-actualsourcecelltrackdeltas-originalratingcheckboxclickSpace-CSScoverhover1point03-resize-allrolecorrectownCC0coversavatarsdecoded-no-search-order-SeeBook-backendclaim'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V132' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V132:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
