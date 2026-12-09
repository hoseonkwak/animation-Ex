/* global console, document, innerWidth, getComputedStyle, t, tSpeed, isSpinning, mona */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5475)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V135_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v135-preview'),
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
  const $ = (s) => scope.locator(s),
    canvas = $('.mona')
  row.assertions = []
  async function state(label) {
    const v = await canvas.evaluate((e) => {
      const pixels = e.getContext('2d').getImageData(0, 0, e.width, e.height).data
      let count = 0,
        left = e.width,
        top = e.height,
        right = -1,
        bottom = -1
      for (let y = 0; y < e.height; y++)
        for (let x = 0; x < e.width; x++)
          if (pixels[(y * e.width + x) * 4 + 3] > 0) {
            count++
            left = Math.min(left, x)
            right = Math.max(right, x)
            top = Math.min(top, y)
            bottom = Math.max(bottom, y)
          }
      return {
        tick: t,
        speed: tSpeed,
        spinning: isSpinning,
        rotate: { x: mona.rotate.x, y: mona.rotate.y, z: mona.rotate.z },
        width: e.width,
        height: e.height,
        engineWidth: mona.width,
        engineHeight: mona.height,
        zoom: mona.zoom,
        png: e.toDataURL(),
        pixels: { count, left, right, top, bottom },
        modelNodes: mona.flatGraph?.length ?? 0,
      }
    })
    expect(v.speed).toBe(1 / 240)
    expect(Math.abs(v.tick / v.speed - Math.round(v.tick / v.speed))).toBeLessThan(0.00001)
    expect(v.pixels.count).toBeGreaterThan(2000)
    expect(v.pixels.left).toBeGreaterThan(0)
    expect(v.pixels.right).toBeLessThan(v.width - 1)
    expect(v.pixels.top).toBeGreaterThan(0)
    expect(v.pixels.bottom).toBeLessThan(v.height - 1)
    expect(v.modelNodes).toBeGreaterThan(15)
    expect(v.engineWidth).toBe(v.width)
    expect(v.engineHeight).toBe(v.height)
    expect(Math.abs(v.zoom - v.width / 600)).toBeLessThan(0.00001)
    const pngSha256 = hash(v.png)
    delete v.png
    row.assertions.push({ label, ...v, pngSha256 })
    await capture(page, row)
    return { ...v, pngSha256 }
  }
  const first = await state('original1over240clock andindependentbrandfreecat initialrender')
  await page.waitForTimeout(450)
  const idle = await state('actual originalidle easedrotate advances CanvasPNG')
  expect(idle.spinning).toBe(true)
  expect(idle.tick).toBeGreaterThan(first.tick)
  expect(idle.pngSha256).not.toBe(first.pngSha256)
  expect(Math.abs(idle.rotate.y)).toBeLessThanOrEqual((2 * Math.PI * 3) / 64 + 0.001)
  let touch
  if (row.width < 700) touch = await page.context().newCDPSession(page)
  async function point(type, x, y) {
    if (touch)
      return touch.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y, radiusX: 2, radiusY: 2, force: 1 }],
      })
    if (type === 'touchStart') {
      await page.mouse.move(x, y)
      return page.mouse.down()
    }
    if (type === 'touchMove') return page.mouse.move(x, y)
    return page.mouse.up()
  }
  async function drag(dx, dy) {
    const b = await canvas.boundingBox(),
      x = b.x + b.width / 2,
      y = b.y + b.height / 2
    await point('touchStart', x, y)
    await expect.poll(() => canvas.evaluate(() => isSpinning)).toBe(false)
    const stopped = await state(
      'native ' + (touch ? 'CDPtouch' : 'mouse') + ' onDragStart stops originalidle',
    )
    for (let n = 1; n <= 8; n++) {
      await point('touchMove', x + (dx * n) / 8, y + (dy * n) / 8)
      await page.waitForTimeout(20)
    }
    await point('touchEnd', x + dx, y + dy)
    await page.waitForTimeout(100)
    const after = await state('actualnative drag rotates originalZdog engine')
    expect(after.spinning).toBe(false)
    expect(after.tick).toBe(stopped.tick)
    expect(
      Math.abs(after.rotate.x - stopped.rotate.x) + Math.abs(after.rotate.y - stopped.rotate.y),
    ).toBeGreaterThan(0.1)
    expect(after.pngSha256).not.toBe(stopped.pngSha256)
    await page.waitForTimeout(350)
    const still = await state('originalidle remainsstopped afteractualdrag')
    expect(still.tick).toBe(after.tick)
    expect(still.rotate).toEqual(after.rotate)
    expect(still.pngSha256).toBe(after.pngSha256)
    return after
  }
  const after = await drag(80, -40)
  await page.setViewportSize({ width: row.width + 80, height: row.height })
  const resized = await state('native resize physicalcanvas andzoom maintains model+stoppedclock')
  expect(resized.rotate).toEqual(after.rotate)
  expect(resized.tick).toBe(after.tick)
  await page.setViewportSize({ width: row.width, height: row.height })
  await state('native widthrestore')
  await drag(-60, 25)
  row.check =
    'sameofficialMITZdog101-original-frameclock1over240-easedsinYcosX-idle-realCanvasPNGchange-originaldragRotate-onDragStart-stop-native' +
    (touch ? 'CDPtouch' : 'mouse') +
    '-twooppositedrags-actualsourceanglesandPNGchange-stoppedclock-andpixelsstable-afterrelease-nativephysicalcanvasresize-zoomwidthOver600-modelpixelbounds-nocrop-allmodelnodes-rendered-independentbrandfreecat-code-not-originalMona-orlogo-recovery-noRNGclockoverride-noexternalrequests'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V135' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V135:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
