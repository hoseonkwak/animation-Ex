/* global console, document, innerWidth, getComputedStyle, gsap, slider, InertiaPlugin */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5489)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V142_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v142-preview'),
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
report.finalJavaScriptSyntaxContracts = []
for (const p of plans) {
  const i = catalog[p.slug],
    html = await readFile(stage + '/runtime/' + p.slug + '/' + i.version + '/index.html', 'utf8')
  let count = 0
  for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    if (m[1].trim()) {
      parse(m[1], { sourceType: 'unambiguous' })
      count++
    }
  }
  report.finalJavaScriptSyntaxContracts.push({ slug: p.slug, inlineScripts: count, passed: true })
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
  await expect($('.js-experience-slide')).toHaveCount(6)
  const photos = await $('img').evaluateAll(async (es) =>
    Promise.all(
      es.map(async (e) => {
        await e.decode()
        return { width: e.naturalWidth, height: e.naturalHeight, src: e.src.slice(0, 25) }
      }),
    ),
  )
  expect(photos.every((x) => x.width === 800 && x.height === 400)).toBe(true)
  row.imageDimensions = photos
  async function state() {
    return await $('.js-experience-slider').evaluate((e) => ({
      x: +gsap.getProperty(slider.slider, 'x'),
      proxyX: slider.draggable.x,
      offset: slider.draggable.offset ?? 0,
      endX: slider.draggable.endX,
      pressed: slider.draggable.isPressed,
      throwing: slider.draggable.isThrowing,
      minX: slider.draggable.minX,
      maxX: slider.draggable.maxX,
      width: slider.sliderWidth,
      sourceWidth: slider.slides[0].offsetWidth * slider.slidesNumb + 1,
      range: slider.slider.clientWidth - e.clientWidth,
      skew: +gsap.getProperty(slider.slider, 'skewX'),
      tweenDuration: slider.draggable.tween?.duration(),
      version: gsap.version,
      tracker: !!InertiaPlugin.getByTarget(slider.slider),
      inertiaTweens: gsap
        .getTweensOf(slider.slider)
        .filter((t) => t.vars.inertia)
        .map((t) => ({ duration: t.duration(), end: t.vars.inertia.x.end })),
    }))
  }
  const first = await state()
  expect(first.width).toBe(first.sourceWidth)
  expect(first.version).toBe('3.15.0')
  expect(first.tracker).toBe(true)
  await page.mouse.move(row.width * 0.5, row.height * 0.5)
  await page.mouse.wheel(0, 120)
  await page.waitForTimeout(750)
  const wheel = await state()
  expect(wheel.x).toBeCloseTo(-240, 2)
  row.assertions.push({ nativeWheel120Original2x: wheel })
  await capture(page, row)
  const bounds = await $('.js-experience-slider').boundingBox(),
    y = bounds.y + bounds.height * 0.55,
    x = row.width * 0.7,
    delta = Math.min(100, row.width * 0.25)
  if (row.width < 500) {
    const c = await page.context().newCDPSession(page)
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let i = 1; i <= 8; i++) {
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x - (delta * i) / 8, y }],
      })
      await page.waitForTimeout(20)
    }
    await page.waitForTimeout(1000)
    const held = await state()
    expect(held.pressed).toBe(true)
    expect(held.x).toBeCloseTo(held.proxyX - held.offset, 2)
    expect(held.x).toBeLessThan(wheel.x - 60)
    row.assertions.push({ nativeTouchHold: held })
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await c.detach()
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    for (let i = 1; i <= 8; i++) {
      await page.mouse.move(x - (delta * i) / 8, y)
      await page.waitForTimeout(20)
    }
    await page.waitForTimeout(1000)
    const held = await state()
    expect(held.pressed).toBe(true)
    expect(held.x).toBeCloseTo(held.proxyX - held.offset, 2)
    expect(held.x).toBeLessThan(wheel.x - 60)
    row.assertions.push({ nativeMouseHold: held })
    await page.mouse.up()
  }
  await page.waitForTimeout(1500)
  const released = await state()
  expect(released.pressed).toBe(false)
  expect(released.skew).toBeCloseTo(0, 2)
  expect(released.x).toBeGreaterThanOrEqual(-released.range - 0.1)
  expect(released.x).toBeLessThanOrEqual(0.1)
  row.assertions.push({ originalOffsetAndRelease: released })
  await capture(page, row)
  const box = $('.js-experience-slider')
  await box.focus()
  await page.keyboard.press('End')
  await page.waitForTimeout(750)
  const end = await state()
  expect(end.x).toBeCloseTo(-end.range, 2)
  row.assertions.push({ nativeEnd: end })
  await page.mouse.wheel(0, 900)
  await page.waitForTimeout(750)
  expect((await state()).x).toBeCloseTo(-end.range, 2)
  await page.keyboard.press('Home')
  await page.waitForTimeout(750)
  expect((await state()).x).toBeCloseTo(0, 2)
  await page.mouse.wheel(0, -900)
  await page.waitForTimeout(750)
  expect((await state()).x).toBeCloseTo(0, 2)
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(750)
  const right = await state()
  expect(right.x).toBeCloseTo(-row.width / 2, 2)
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(750)
  expect((await state()).x).toBeCloseTo(0, 2)
  row.assertions.push({ nativeBoundaryClampsAndArrowMovement: true })
  await page.setViewportSize({ width: row.width === 390 ? 420 : 1120, height: row.height - 70 })
  await page.waitForTimeout(400)
  const resized = await state()
  expect(resized.width).toBe(resized.sourceWidth)
  expect(resized.x).toBeGreaterThanOrEqual(-resized.range - 0.1)
  expect(resized.x).toBeLessThanOrEqual(0.1)
  row.assertions.push({ nativeResizeBounds: resized })
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(400)
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(750)
  await capture(page, row)
  const fastBox = await $('.js-experience-slider').boundingBox(),
    fastY = fastBox.y + fastBox.height * 0.55,
    fastX = row.width * 0.75,
    fastDelta = Math.min(140, row.width * 0.35)
  if (row.width < 500) {
    const c = await page.context().newCDPSession(page)
    await c.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: fastX, y: fastY }],
    })
    for (let i = 1; i <= 10; i++) {
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: fastX - (fastDelta * i) / 10, y: fastY }],
      })
      await page.waitForTimeout(20)
    }
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await c.detach()
  } else {
    await page.mouse.move(fastX, fastY)
    await page.mouse.down()
    for (let i = 1; i <= 10; i++) {
      await page.mouse.move(fastX - (fastDelta * i) / 10, fastY)
      await page.waitForTimeout(20)
    }
    await page.mouse.up()
  }
  const flingStart = await state()
  expect(flingStart.inertiaTweens.length).toBeGreaterThan(0)
  expect(flingStart.inertiaTweens[0].duration).toBeCloseTo(flingStart.tweenDuration, 4)
  await expect
    .poll(
      async () => {
        const a = await state()
        return !a.throwing && a.inertiaTweens.length === 0
      },
      { timeout: 12000 },
    )
    .toBe(true)
  const flingEnd = await state()
  expect(flingEnd.x).toBeCloseTo(flingStart.inertiaTweens[0].end, 2)
  expect(flingEnd.x).toBeLessThan(flingStart.x - 5)
  row.assertions.push({
    nativeFastFlingOriginalVelocityThresholdAndDuration: { before: flingStart, after: flingEnd },
  })
  await capture(page, row)
  row.check =
    'raw-and-final-hashes; officialGSAP315-Inertia-Draggable-no-legacyThrowProps; original6slide-proxywidth-firstwidth-timescountplus1; actualnativewheel-exact2x-and-both-boundaries; actualnative-mouse-and-CDPtouch-drag-held-originalpoint8follow-xproxy-minus-offset; releasebounds-skewreset; nativeHomeEndArrow-samepositionfunction; responsive-recomputed-bounds; ownSVGphotos; two-viewports-two-independent-runs; no-external-network'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V142' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V142:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
