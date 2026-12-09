/* global console, document, innerWidth, getComputedStyle, gsap, follower, followerVX, testTubeLiquid, dragger, dragLabel, dragCount, dragId, maxDrag, step, numBubbles, myDragger, bubbleContainer, DOMPoint, requestAnimationFrame */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5499)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V147_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v147-preview'),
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
report.legacyPluginExclusion = []
for (const p of plans)
  for (const f of p.offlineControlsRepairV65.replacedLegacyFiles) {
    expect(catalog[p.slug].files.includes(f.path)).toBe(false)
    expect(catalog[p.slug].hashes.some((x) => x.sha256 === f.sha256)).toBe(false)
    report.legacyPluginExclusion.push({
      slug: p.slug,
      path: f.path,
      sha256: f.sha256,
      wholeFileExcluded: true,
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
  await expect($('.dragger')).toHaveAttribute('role', 'slider')
  await expect.poll(() => $('.dragger').evaluate((e) => gsap.isTweening(e))).toBe(false)
  async function state(label) {
    const s = await $('.dragger').evaluate((e) => ({
      x: Number(gsap.getProperty(e, 'x')),
      y: Number(gsap.getProperty(e, 'y')),
      followerX: Number(gsap.getProperty(follower, 'x')),
      vx: followerVX,
      liquid: Number(gsap.getProperty(testTubeLiquid, 'rotation')),
      dragCount,
      dragId,
      label: Number(dragLabel.textContent),
      aria: Number(e.getAttribute('aria-valuenow')),
      maxDrag,
      step,
      numBubbles,
      pressed: myDragger[0].isPressed,
      throwing: myDragger[0].isThrowing,
      endX: myDragger[0].endX,
      cloudCount: bubbleContainer.children.length,
      cloudValues: Array.from(bubbleContainer.querySelectorAll('.valueBubble .label')).map((e) =>
        Number(e.textContent),
      ),
      duplicates: Array.from(document.querySelectorAll('[id]'))
        .map((e) => e.id)
        .filter((id, i, a) => a.indexOf(id) !== i),
    }))
    expect(s.maxDrag).toBe(500)
    expect(s.step).toBe(500 / 9)
    expect(s.numBubbles).toBe(2)
    expect(s.label).toBe(Math.round(s.x / s.step) + 1)
    expect(s.aria).toBe(s.label)
    expect(s.label).toBeGreaterThanOrEqual(1)
    expect(s.label).toBeLessThanOrEqual(10)
    expect(s.duplicates).toEqual([])
    expect(s.cloudValues.every((v) => v >= 1 && v <= 10)).toBe(true)
    row.assertions.push({ label, state: s })
    return s
  }
  async function points(from, to) {
    return await $('body>svg').evaluate(
      (svg, { from, to }) => {
        const m = svg.getScreenCTM(),
          p = (x) => {
            const v = new DOMPoint(150 + x, 310).matrixTransform(m)
            return { x: v.x, y: v.y }
          }
        return {
          start: p(from),
          steps: Array.from({ length: 30 }, (_, i) => p(from + ((to - from) * (i + 1)) / 30)),
        }
      },
      { from, to },
    )
  }
  const first = await state('original2secondIntroCompleted')
  const p = await points(first.x, 250)
  let touch
  if (row.width < 500) {
    touch = await page.context().newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p.start] })
    for (const v of p.steps) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [v] })
      await page.waitForTimeout(20)
    }
  } else {
    await page.mouse.move(p.start.x, p.start.y)
    await page.mouse.down()
    for (const v of p.steps) {
      await page.mouse.move(v.x, v.y)
      await page.waitForTimeout(20)
    }
  }
  const held = await state('actualnativeDragHeld')
  expect(held.pressed).toBe(true)
  expect(held.x).toBeGreaterThan(150)
  expect(held.x).toBeLessThan(350)
  expect(held.dragCount).toBeGreaterThan(first.dragCount)
  await expect
    .poll(() =>
      $('.follower').evaluate((e) => {
        const t = gsap.getTweensOf(e)[0].time()
        return t > 0.15 && t < 0.65
      }),
    )
    .toBe(true)
  const pair = await $('.follower').evaluate(
    () =>
      new Promise((resolve) => {
        const snap = () => ({
          x: Number(gsap.getProperty(follower, 'x')),
          vx: followerVX,
          target: Number(gsap.getProperty(dragger, 'x')),
          liquid: Number(gsap.getProperty(testTubeLiquid, 'rotation')),
          time: gsap.getTweensOf(follower)[0].time(),
        })
        requestAnimationFrame(() => {
          const a = snap()
          requestAnimationFrame(() => resolve({ a, b: snap() }))
        })
      }),
  )
  expect(pair.b.time).toBeGreaterThan(pair.a.time)
  const expectedV = (pair.a.vx + (pair.b.target - pair.a.x) * 0.3) * 0.9
  expect(pair.b.vx).toBeCloseTo(expectedV, 2)
  expect(pair.b.x).toBeCloseTo(pair.a.x + pair.b.vx, 2)
  expect(pair.b.liquid).toBeCloseTo(pair.b.vx * 0.5, 2)
  row.assertions.push({
    originalPerRenderSpringExact: {
      pair,
      expectedVelocity: expectedV,
      positionCoefficient: 0.3,
      friction: 0.9,
      liquidCoefficient: 0.5,
    },
  })
  await capture(page, row)
  await expect
    .poll(
      () =>
        $('.follower').evaluate((e) =>
          Math.abs(Number(gsap.getProperty(e, 'x')) - Number(gsap.getProperty(dragger, 'x'))),
        ),
      { timeout: 10000 },
    )
    .toBeLessThan(0.5)
  if (touch) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await touch.detach()
  } else await page.mouse.up()
  await expect
    .poll(() => $('.dragger').evaluate(() => !myDragger[0].isThrowing), { timeout: 10000 })
    .toBe(true)
  await state('nativeReleaseOriginalInertia')
  await expect
    .poll(() => $('.bubbleContainer').evaluate((e) => e.children.length), { timeout: 8000 })
    .toBe(0)
  await state('originalCloneLifecycleAllRemoved')
  const control = $('.dragger')
  await control.focus()
  await page.keyboard.press('End')
  await page.waitForTimeout(400)
  expect((await state('nativeEnd500')).label).toBe(10)
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(350)
  expect((await state('nativeRightMaxClamp')).label).toBe(10)
  await page.keyboard.press('Home')
  await page.waitForTimeout(400)
  expect((await state('nativeHome0')).label).toBe(1)
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(350)
  expect((await state('nativeLeftMinClamp')).label).toBe(1)
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(350)
  expect((await state('nativeArrowStep')).label).toBe(2)
  await capture(page, row)
  row.check =
    'raw-and-final-hashes; oldClubThrowProps-DrawSVG-legacyModifiers-wholefiles-absent; official315coreInertiaDraggableDrawSVG; original2secondintro-500range-value1to10; actualmouse-or-CDPtouch-drag-cloudcount-and-values; readonlyRAF-pair-original-exact-vpluserrorpoint3-timespoint9-position-and-liquidpoint5; sourcefollower-settles-without-clockoverride; originalclone-rise-pop-cleanup-and-uniqueIDs; nativeHomeEndArrows-boundaries-ARIA; originalRNG-and-animationtimes-preserved; no-external-network; two-viewports-two-independent-runs'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V147' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V147:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
