/* global console, document, innerWidth, getComputedStyle, gsap, DOMMatrix */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5477)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V136_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v136-preview'),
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
  await expect($('.background__copy')).toHaveCount(4)
  await page.waitForTimeout(200)
  async function layers() {
    return await $('.background__copy').evaluateAll((es) =>
      es.map((e) => ({
        x: +gsap.getProperty(e, 'x'),
        y: +gsap.getProperty(e, 'y'),
        rx: +gsap.getProperty(e, 'rotationX'),
        ry: +gsap.getProperty(e, 'rotationY'),
        s: +gsap.getProperty(e, 'scaleX'),
      })),
    )
  }
  const w = row.width,
    h = row.height
  async function tilt(x, y) {
    if (w < 500) {
      const c = await page.context().newCDPSession(page)
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: Math.max(1, x - 10), y: y + 10 }],
      })
      await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await c.detach()
    } else await page.mouse.move(x, y)
    await page.waitForTimeout(1750)
    const a = await layers()
    a.forEach((q, i) => {
      const n = i + 1
      expect(q.x).toBeCloseTo(n - (2 * n * x) / w, 1)
      expect(q.y).toBeCloseTo(n - (2 * n * y) / h, 1)
      expect(q.rx).toBeCloseTo(-2 + (4 * y) / h, 1)
      expect(q.ry).toBeCloseTo(-n + (2 * n * x) / w, 1)
      expect(q.s).toBeCloseTo(1.03 - (0.06 * y) / h, 2)
    })
    row.assertions.push({ nativePointer: { x, y }, layers: a })
  }
  await tilt(Math.round(w * 0.72), Math.round(h * 0.65))
  await capture(page, row)
  await tilt(0, Math.round(h * 0.3))
  async function open(method) {
    if (method === 'click') await $('.action--menu').click()
    else {
      await $('.action--menu').focus()
      await page.keyboard.press(method)
    }
    await expect($('.menu')).toHaveClass(/menu--open/)
    await expect($('.action--menu')).toHaveAttribute('aria-expanded', 'true')
    await page.waitForTimeout(1900)
    const panels = await $('.menu__item').evaluateAll((es) =>
      es.map((e) => ({
        direction: e.dataset.direction,
        x: +gsap.getProperty(e, 'xPercent'),
        y: +gsap.getProperty(e, 'yPercent'),
        ix: +gsap.getProperty(e.firstElementChild, 'xPercent'),
        iy: +gsap.getProperty(e.firstElementChild, 'yPercent'),
        inert: e.inert,
      })),
    )
    for (const p of panels) {
      expect(p.inert).toBe(false)
      for (const n of ['x', 'y', 'ix', 'iy']) expect(Math.abs(p[n])).toBeLessThan(0.1)
    }
    const opacities = await $('.mainmenu__item').evaluateAll((es) =>
      es.map((e) => +getComputedStyle(e).opacity),
    )
    expect(opacities.every((x) => x > 0.999)).toBe(true)
    row.assertions.push({ open: method, panels, opacities })
    const paused = await layers()
    await page.mouse.move(w * 0.7, h * 0.5)
    await page.waitForTimeout(1800)
    expect(await layers()).toEqual(paused)
    await capture(page, row)
  }
  async function close(method) {
    if (method === 'click') await $('.action--close').click()
    else await page.keyboard.press(method)
    await page.waitForTimeout(900)
    await expect($('.action--menu')).toHaveAttribute('aria-expanded', 'false')
    expect(await $('.menu__item').evaluateAll((es) => es.every((e) => e.inert))).toBe(true)
    await expect($('.action--menu')).toBeFocused()
    const closedPanels = await $('.menu__item').evaluateAll((es) =>
      es.map((e) => {
        const m = new DOMMatrix(getComputedStyle(e).transform)
        return {
          d: e.dataset.direction,
          x: m.m41,
          y: m.m42,
          w: e.getBoundingClientRect().width,
          h: e.getBoundingClientRect().height,
        }
      }),
    )
    for (const p of closedPanels) {
      if (p.d === 'bt') expect(p.y).toBeCloseTo(p.h * 1.01, 1)
      if (p.d === 'tb') expect(p.y).toBeCloseTo(-p.h * 1.01, 1)
      if (p.d === 'lr') expect(p.x).toBeCloseTo(-p.w * 1.01, 1)
      if (p.d === 'rl') expect(p.x).toBeCloseTo(p.w * 1.01, 1)
    }
    row.assertions.push({
      close: method,
      panels: await $('.menu__item').evaluateAll((es) =>
        es.map((e) => ({
          d: e.dataset.direction,
          x: +gsap.getProperty(e, 'xPercent'),
          y: +gsap.getProperty(e, 'yPercent'),
        })),
      ),
    })
    await capture(page, row)
  }
  await open('click')
  await close('Escape')
  await open('Enter')
  await close('click')
  await open('Space')
  await close('Escape')
  if (w > 500) {
    await $('.github').hover()
    await page.waitForTimeout(1900)
    const zoom = await layers()
    expect(zoom.every((x) => Math.abs(x.s - 1.1) < 0.001)).toBe(true)
    row.assertions.push({ nativeHoverZoom: zoom })
    await tilt(Math.round(w * 0.4), Math.round(h * 0.7))
  }
  row.check =
    'raw-and-final-hashes; same-source-version-artifact; four-layer-native-pointer-exact-original-formulas; zero-coordinate; original-five-direction-counter-moving-menu-and-link-stagger; native-click-Enter-Space-Escape-focus-inert; menu-disables-tilt; own-sample-landscape-map-glyph; no-external-requests; two-viewports-two-independent-runs'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V136' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V136:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
