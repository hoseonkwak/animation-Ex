/* global console, document, innerWidth, innerHeight, getComputedStyle, can, scrollY */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5483)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V139_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v139-preview'),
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
  await expect($('.bg-canvas')).toHaveCount(1)
  await expect
    .poll(() =>
      $('.bg-canvas').evaluate(
        () => can.elements.filter((e) => typeof e.speed === 'number').length,
      ),
    )
    .toBeGreaterThan(0)
  async function state() {
    return await $('.bg-canvas').evaluate((e) => ({
      canvas: { width: e.width, height: e.height },
      viewport: { width: innerWidth, height: innerHeight },
      scrollY,
      sceneY: can.y,
      dampedY: can._y,
      bodyWidth: document.body.clientWidth,
      bodyHeight: document.body.clientHeight,
      stars: can.elements.filter((e) => e.size === 4).length,
      clouds: can.elements
        .filter((e) => typeof e.speed === 'number')
        .map((e) => ({
          x: e.x,
          y: e.y,
          origY: e.origY,
          speed: e.speed,
          distance: e.distance,
          maxX: e.maxX,
          width: e.width,
          height: e.height,
        })),
      png: e.toDataURL(),
    }))
  }
  const first = await state()
  expect(first.stars).toBe(300)
  expect(first.clouds.length).toBe(Math.floor((first.bodyWidth * first.bodyHeight) / (510 * 260)))
  for (const c of first.clouds) {
    expect(c.distance).toBeGreaterThanOrEqual(0.4)
    expect(c.distance).toBeLessThanOrEqual(1.2)
    expect(c.width).toBeGreaterThanOrEqual(400)
    expect(c.width).toBeLessThanOrEqual(700)
    expect(c.height).toBeGreaterThanOrEqual(200)
    expect(c.height).toBeLessThanOrEqual(260)
    expect(c.speed / c.distance).toBeGreaterThanOrEqual(0.2)
    expect(c.speed / c.distance).toBeLessThanOrEqual(0.4)
  }
  await page.waitForTimeout(220)
  const timed = await state(),
    frames = (first.clouds[0].x - timed.clouds[0].x) / first.clouds[0].speed
  expect(frames).toBeGreaterThan(0)
  expect(Math.abs(frames - Math.round(frames))).toBeLessThan(0.00001)
  timed.clouds.forEach((c, i) =>
    expect(c.x).toBeCloseTo(first.clouds[i].x - first.clouds[i].speed * frames, 5),
  )
  expect(hash(first.png)).not.toBe(hash(timed.png))
  row.assertions.push({
    original300stars: first.stars,
    areaCloudCount: first.clouds.length,
    originalPerRenderSpeedFrames: frames,
    beforeCanvasPngSha256: hash(first.png),
    afterCanvasPngSha256: hash(timed.png),
  })
  await page.mouse.move(row.width * 0.5, row.height * 0.5)
  await page.mouse.wheel(0, 500)
  await expect
    .poll(() => $('.bg-canvas').evaluate(() => can.y === scrollY && scrollY > 400))
    .toBe(true)
  const a = await state()
  await page.waitForTimeout(220)
  const b = await state(),
    n = Math.round((a.clouds[0].x - b.clouds[0].x) / a.clouds[0].speed)
  expect(n).toBeGreaterThan(0)
  expect(b.scrollY).toBe(a.scrollY)
  expect(b.sceneY).toBe(a.sceneY)
  const expected = -a.sceneY + (a.dampedY + a.sceneY) * Math.pow(39 / 40, n)
  expect(b.dampedY).toBeCloseTo(expected, 4)
  expect(b.dampedY).toBeLessThan(a.dampedY)
  expect(hash(a.png)).not.toBe(hash(b.png))
  row.assertions.push({
    nativeWheel: true,
    scrollY: b.scrollY,
    originalDamping40: { before: a.dampedY, after: b.dampedY, renderSteps: n, expected },
    canvasPngSha256: hash(b.png),
  })
  await capture(page, row)
  await page.mouse.wheel(0, -500)
  await expect.poll(() => $('.bg-canvas').evaluate(() => scrollY)).toBe(0)
  await page.waitForTimeout(1100)
  const reverse = await state()
  expect(reverse.sceneY).toBe(0)
  expect(Math.abs(reverse.dampedY)).toBeLessThan(Math.abs(b.dampedY))
  row.assertions.push({ nativeReverseWheel: true, dampedY: reverse.dampedY })
  await page.setViewportSize({ width: row.width === 390 ? 420 : 1120, height: row.height - 70 })
  await page.waitForTimeout(500)
  const resized = await state()
  expect(resized.canvas).toEqual(resized.viewport)
  expect(resized.clouds.length).toBe(first.clouds.length)
  for (const c of resized.clouds) {
    expect(c.maxX).toBe(resized.bodyWidth)
    expect(c.y).toBeCloseTo(c.origY * (resized.bodyHeight / first.bodyHeight), 5)
  }
  row.assertions.push({
    resize: {
      canvas: resized.canvas,
      sourceYScaling: true,
      cloudCountUnchanged: resized.clouds.length,
    },
  })
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(400)
  await capture(page, row)
  row.check =
    'raw-and-final-hashes; original-inline-Canvallax121-preserved; original300stars-and-areaCloudCount; timed-only-original-frame-cloud-speed-integer-steps; native-wheel-forward-reverse-original-damping40-exact-pow39over40; original-resize-origY-scaling-and-canvasdimensions; actualCanvasPNGchange; no-clock-or-RNGoverride; independent70pixel-softcloudSVG; two-viewports-two-independent-runs; no-external-network'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V139' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V139:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
