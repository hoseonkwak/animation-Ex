/* global console, document, innerWidth, tl2, pos, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5443)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V119_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v119-preview'),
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
    mask = $('#masker')
  row.assertions = []
  row.pointerDevice = row.width < 600 ? 'native-mouse-and-CDP-touch' : 'native-mouse'
  await expect($('base')).toHaveCount(0)
  expect(
    await $('body').evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
      return new Set(ids).size === ids.length
    }),
  ).toBe(true)
  await $('#main-overlay-mask').evaluate(async (e) => {
    const image = new document.defaultView.Image()
    image.src = e.href.baseVal
    await image.decode()
  })
  await $('#main-background-mark').evaluate(async (e) => {
    const image = new document.defaultView.Image()
    image.src = e.href.baseVal
    await image.decode()
  })
  async function point(x, y, label) {
    x = Math.floor(x)
    y = Math.floor(y)
    await page.mouse.move(x, y, { steps: 8 })
    const expected = await $('#main-svg_bg').evaluate(
      (e, { x, y }) => {
        const p = e.createSVGPoint()
        p.x = x
        p.y = y
        const result = p.matrixTransform(e.getScreenCTM().inverse())
        return { x: result.x, y: result.y }
      },
      { x, y },
    )
    await expect
      .poll(() =>
        mask.evaluate(
          (e, p) => Math.abs(e.cx.baseVal.value - p.x) + Math.abs(e.cy.baseVal.value - p.y),
          expected,
        ),
      )
      .toBeLessThan(1)
    const actual = await mask.evaluate((e) => ({
      x: e.cx.baseVal.value,
      y: e.cy.baseVal.value,
      r: e.r.baseVal.value,
    }))
    row.assertions.push({ actualNativeInput: label, physical: { x, y }, expected, actual })
    await capture(page, row)
  }
  async function expanded(label) {
    await expect.poll(() => mask.getAttribute('r')).toBe('2400')
    const hashOpen = hash(await page.locator('iframe').screenshot())
    row.assertions.push({
      actualNativeInput: label,
      r: 2400,
      sourceFrameSha256: hashOpen,
      timeline: await $('body').evaluate(() => ({
        progress: tl2.progress(),
        reversed: tl2.reversed(),
      })),
    })
    return hashOpen
  }
  async function released(label, hashOpen) {
    await expect.poll(() => mask.evaluate((e) => e.r.baseVal.value)).toBeLessThan(241)
    const hashClosed = hash(await page.locator('iframe').screenshot())
    expect(hashClosed).not.toBe(hashOpen)
    row.assertions.push({
      actualNativeInput: label,
      sourceFrameSha256: hashClosed,
      actualMaskedPixelsChanged: true,
      timeline: await $('body').evaluate(() => ({
        progress: tl2.progress(),
        reversed: tl2.reversed(),
      })),
    })
    await capture(page, row)
  }
  await point(
    row.width * 0.25,
    row.height * 0.35,
    'original inverseScreenCTM native pointer first quadrant',
  )
  await point(
    row.width * 0.75,
    row.height * 0.6,
    'original inverseScreenCTM native pointer opposite quadrant',
  )
  if (row.width >= 600) {
    const cursor = await $('body').evaluate(() => ({ x: pos.x, y: pos.y }))
    expect(cursor.x).toBeCloseTo(Math.floor(row.width * 0.75), 0)
    expect(cursor.y).toBeCloseTo(Math.floor(row.height * 0.6), 0)
    row.assertions.push({
      sourceObservation: 'original lerp.2 decorative cursor follows actual pointer',
      cursor,
    })
  }
  await page.mouse.down()
  const open = await expanded('native pointer down holds original2s radius240to2400 timeline')
  await page.mouse.up()
  await released('native pointer up reverses to240', open)
  if (row.width < 600) {
    const cdp = await page.context().newCDPSession(page),
      x = Math.floor(row.width * 0.5),
      y = Math.floor(row.height * 0.45)
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ id: 1, x, y, radiusX: 5, radiusY: 5, force: 1 }],
    })
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ id: 1, x: x + 12, y: y + 12, radiusX: 5, radiusY: 5, force: 1 }],
    })
    const opened = await expanded('real native CDP touchStart-move-hold through Pointer events')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await released('real native CDP touchEnd reverses same original timeline', opened)
    await cdp.detach()
  }
  const before = await $('#main-svg_bg').getAttribute('height')
  await page.setViewportSize({ width: row.width, height: row.height - 40 })
  await page.waitForTimeout(350)
  const resized = await $('#main-svg_bg').evaluate((e) => ({
    width: +e.getAttribute('width'),
    height: +e.getAttribute('height'),
  }))
  expect(resized.height).not.toBe(+before)
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(350)
  const glyphs = await $('#main-svg_bg').evaluate((e) =>
    [...e.querySelectorAll('#mask-text text')].map((text) => {
      const b = text.getBBox(),
        m = text.getScreenCTM()
      return {
        id: text.id,
        left: b.x * m.a + m.e,
        right: (b.x + b.width) * m.a + m.e,
        top: b.y * m.d + m.f,
        bottom: (b.y + b.height) * m.d + m.f,
      }
    }),
  )
  for (const g of glyphs) {
    expect(g.left).toBeGreaterThanOrEqual(row.width < 600 ? 20 : -1)
    expect(g.right).toBeLessThanOrEqual(row.width + 1)
  }
  row.assertions.push({
    actualNativeInput: 'native height-only viewport resize/restoration and actual SVG glyph bounds',
    resized,
    glyphs,
  })
  await point(
    row.width * 0.4,
    row.height * 0.55,
    'final actual native pointer after height-only resize',
  )
  row.check =
    'original-SVG2image-radial-text-mask-inverseScreenCTM-pointer-chase088s-pressradius240to2400-2second-reverse-actual-sourcepixels-cursorlerp02;realnative-pointer-and-mobile-CDPtouch-holdend-not-evaluateclick;height-only-resize-glyphbounds-localfragments-base-removed-bounded-userSpace-mask-independent2SVG-official315-no-original-photo-equivalence'
}
async function verify(plan, run, viewport) {
  const item = catalog[plan.slug],
    page = await browser.newPage({ viewport, hasTouch: viewport.width < 600 }),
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
  await Promise.all([worker()])
  report.complete = true
  report.passed = report.items.filter((item) => item.passed).length
  await writeFile(
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V119' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V119:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
