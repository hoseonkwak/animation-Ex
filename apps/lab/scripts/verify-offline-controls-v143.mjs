/* global console, document, innerWidth, getComputedStyle, gsap, dialDragger, dialContainer, selectionLabel, dialStep, dialMaxRot, numDialMarkers, displayIntervalValue, centerLabel, iconDataArray, currentColor, startTl, iconGroup, DOMPoint */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5491)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V143_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v143-preview'),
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
report.legacyMembershipExclusion = []
for (const p of plans) {
  const r = p.offlineControlsRepairV65,
    item = catalog[p.slug]
  for (const f of r.removedLegacyMembershipFiles) {
    expect(item.files.includes(f.path)).toBe(false)
    expect(item.hashes.some((x) => x.sha256 === f.sha256)).toBe(false)
    report.legacyMembershipExclusion.push({
      slug: p.slug,
      path: f.path,
      sha256: f.sha256,
      wholeFileAbsent: true,
    })
  }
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
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(() => $('#powerBtn').evaluate((e) => +getComputedStyle(e).opacity))
    .toBeGreaterThan(0.999)
  await page.waitForTimeout(100)
  if (row.run === 2) {
    await $('#powerBtn').focus()
    await page.keyboard.press('Enter')
  } else if (row.width < 500) await $('#powerBtn').tap()
  else await $('#powerBtn').click()
  await expect.poll(() => $('#dialContainer').evaluate(() => globalThis.page)).toBe(0)
  await expect.poll(() => $('#dialContainer').evaluate(() => dialDragger[0].enabled())).toBe(true)
  await page.waitForTimeout(1500)
  async function state(label) {
    const s = await $('#dialContainer').evaluate((e) => ({
      mode: globalThis.page,
      name: selectionLabel.textContent,
      rotation: +gsap.getProperty(e, 'rotation'),
      step: dialStep,
      maxRotation: dialMaxRot,
      markers: numDialMarkers,
      interval: displayIntervalValue,
      value: parseFloat(centerLabel.textContent),
      stored: iconDataArray[globalThis.page].storedRotation,
      range: { min: iconDataArray[globalThis.page].min, max: iconDataArray[globalThis.page].max },
      color: currentColor,
      markerCount: document.querySelectorAll('.dialMarker').length,
      numberCount: document.querySelectorAll('.dialNumber').length,
      enabled: dialDragger[0].enabled(),
      throwing: dialDragger[0].isThrowing,
      pressed: dialDragger[0].isPressed,
      physics: {
        dragResistance: dialDragger[0].vars.dragResistance,
        resistance: dialDragger[0].vars.resistance,
        overshootTolerance: dialDragger[0].vars.overshootTolerance,
      },
      timeScale: startTl.timeScale(),
      iconX: +gsap.getProperty(iconGroup, 'x'),
      icons: Array.from(document.querySelectorAll('.icon')).map((e) => getComputedStyle(e).fill),
      duplicateIds: Array.from(document.querySelectorAll('[id]'))
        .map((e) => e.id)
        .filter((id, i, ids) => ids.indexOf(id) !== i),
    }))
    expect(s.maxRotation).toBe(224)
    expect(s.rotation).toBeGreaterThanOrEqual(-112.001)
    expect(s.rotation).toBeLessThanOrEqual(112.001)
    expect(s.value).toBe(s.range.min + Math.round((Math.abs(112 + s.rotation) / 224) * s.markers))
    expect(s.markerCount).toBe(s.markers + 1)
    expect(s.numberCount).toBe(Math.floor(s.markers / s.interval) + 1)
    expect(s.duplicateIds).toEqual([])
    expect(s.timeScale).toBe(2)
    expect(s.physics).toEqual({ dragResistance: 0.5, resistance: 2000, overshootTolerance: 0 })
    row.assertions.push({ label, state: s })
    await capture(page, row)
    return s
  }
  await state('nativepower-originaltiming-and-firstmode')
  const names = ['LIGHTING', 'VOLUME', 'AIR TEMP', 'FAN SPEED'],
    ranges = [
      [0, 100],
      [20, 140],
      [10, 30],
      [0, 200],
    ]
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press(String(i + 1))
    await page.waitForTimeout(1800)
    const s = await state('native numeric mode' + (i + 1))
    expect(s.mode).toBe(i)
    expect(s.name).toBe(names[i])
    expect([s.range.min, s.range.max]).toEqual(ranges[i])
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(100)
    const n = await state('native increment mode' + (i + 1))
    expect(n.value).toBe(Math.min(s.range.max, s.value + 1))
    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(100)
    const back = await state('native decrement mode' + (i + 1))
    expect(back.value).toBe(s.value)
  }
  for (let i = 0; i < 230; i++) await page.keyboard.press('ArrowUp')
  expect((await state('nativefanUpperBound')).value).toBe(200)
  for (let i = 0; i < 230; i++) await page.keyboard.press('ArrowDown')
  expect((await state('nativefanLowerBound')).value).toBe(0)
  const points = await $('body>svg').evaluate((svg) => {
    const matrix = svg.getScreenCTM(),
      point = (a) => {
        const r = (a * Math.PI) / 180,
          p = new DOMPoint(400 + 160 * Math.cos(r), 356 + 160 * Math.sin(r)).matrixTransform(matrix)
        return { x: p.x, y: p.y }
      }
    return {
      start: point(-90),
      steps: Array.from({ length: 10 }, (_, i) => point(-90 + (i + 1) * 6)),
    }
  })
  if (row.width < 500) {
    const c = await page.context().newCDPSession(page)
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [points.start] })
    for (const p of points.steps) {
      await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] })
      await page.waitForTimeout(20)
    }
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await c.detach()
  } else {
    await page.mouse.move(points.start.x, points.start.y)
    await page.mouse.down()
    for (const p of points.steps) {
      await page.mouse.move(p.x, p.y)
      await page.waitForTimeout(20)
    }
    await page.mouse.up()
  }
  await expect
    .poll(
      () =>
        $('#dialContainer').evaluate(
          () => !dialDragger[0].isThrowing && !gsap.isTweening(dialContainer),
        ),
      { timeout: 12000 },
    )
    .toBe(true)
  const afterDrag = await state('actual mouse or CDPtouch rotation plusinertia')
  expect(afterDrag.value).toBeGreaterThan(5)
  expect(afterDrag.rotation / afterDrag.step).toBeCloseTo(
    Math.round(afterDrag.rotation / afterDrag.step),
    2,
  )
  expect(afterDrag.stored).toBeCloseTo(afterDrag.rotation, 3)
  await page.keyboard.press('1')
  await page.waitForTimeout(1800)
  await state('awayfromfan')
  await page.keyboard.press('4')
  await page.waitForTimeout(1800)
  const restored = await state('returnfan retains finalinertia angle')
  expect(restored.rotation).toBeCloseTo(afterDrag.rotation, 3)
  await page.keyboard.press('1')
  await page.waitForTimeout(1800)
  await $('#volumeIcon').click()
  await page.waitForTimeout(1800)
  expect((await state('nativeSVGiconclick')).mode).toBe(1)
  row.check =
    'raw-and-final-hashes; oldClubThrowProps-and-DrawSVG-wholefiles-absent; official315-Inertia-DrawSVG-Draggable; originalnativepower-timeline-timeScale2; originalfourmode-ranges-marker-counts-labels-values-and-224degree-formula; native1to4-Arrows-increment-and-bothbounds; actualmouse-or-CDPtouch-rotation-and-inertia-snap; finalangle-stored-and-mode-restored; nativeSVGiconclick; uniqueclonedIDs; nohardwareclaim; two-viewports-two-independent-runs'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V143' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V143:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
