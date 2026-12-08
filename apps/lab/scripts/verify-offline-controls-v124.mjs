/* global console, document, innerWidth, getComputedStyle, innerHeight, DOMMatrix */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5453)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V124_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v124-preview'),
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
    car = $('.progresscar'),
    debug = $('#debug-toggle')
  row.assertions = []
  async function state(label) {
    await page.waitForTimeout(130)
    const v = await car.evaluate((e) => {
      const root = document.scrollingElement || document.documentElement,
        extent = root.scrollHeight - innerHeight,
        ratio = extent > 0 ? root.scrollTop / extent : 0,
        width = Math.min(innerWidth / 3, 600),
        road = innerWidth - width,
        m = new DOMMatrix(getComputedStyle(e).transform)
      return {
        viewport: innerWidth,
        width,
        road,
        top: root.scrollTop,
        extent,
        ratio,
        cssRatio: +getComputedStyle(document.documentElement).getPropertyValue('--scroll-y-1'),
        cssWidth: +getComputedStyle(document.documentElement).getPropertyValue('--car-width'),
        x: m.e,
        rectWidth: e.getBoundingClientRect().width,
        debug: document.body.classList.contains('debug'),
        wheel: [...e.querySelectorAll('.wheel')].map((w) => {
          const m = new DOMMatrix(getComputedStyle(w).transform),
            b = w.getBoundingClientRect()
          return {
            a: m.a,
            b: m.b,
            c: m.c,
            d: m.d,
            size: parseFloat(getComputedStyle(w).width),
            x: b.x,
            y: b.y,
          }
        }),
      }
    })
    expect(Math.abs(v.cssRatio - v.ratio)).toBeLessThan(0.0001)
    expect(Math.abs(v.cssWidth - v.width)).toBeLessThan(0.001)
    expect(Math.abs(v.x - v.road * v.ratio)).toBeLessThan(0.02)
    expect(Math.abs(v.rectWidth - v.width)).toBeLessThan(0.02)
    const angle = (2 * Math.PI * v.ratio * v.road) / (3.14159 * (v.width / 14))
    for (const w of v.wheel) {
      expect(Math.abs(w.size - v.width / 14)).toBeLessThan(0.02)
      expect(Math.abs(w.a - Math.cos(angle))).toBeLessThan(0.001)
      expect(Math.abs(w.b - Math.sin(angle))).toBeLessThan(0.001)
    }
    row.assertions.push({ label, ...v, expectedAngle: angle })
    await capture(page, row)
    return v
  }
  const first = await state('initial source position0')
  expect(first.ratio).toBe(0)
  const box = await $('article').boundingBox()
  await page.mouse.move(
    Math.min(row.width - 30, box.x + 60),
    Math.min(row.height - 100, box.y + 80),
  )
  await page.mouse.wheel(0, 520)
  const mid = await state('native wheel intermediate distance and circumference rotations')
  expect(mid.ratio).toBeGreaterThan(0)
  await page.mouse.wheel(0, 50000)
  const end = await state('native wheel full extent x=roadlength')
  expect(end.ratio).toBe(1)
  await page.mouse.wheel(0, -650)
  const reverse = await state('native reverse wheel wheelangle retreats')
  expect(reverse.ratio).toBeLessThan(1)
  await debug.check()
  await expect($('body')).toHaveClass(/debug/)
  const mode = await state('native originaldebug checkbox shows ruler and moving wheels')
  expect(mode.debug).toBe(true)
  await expect($('.ruler')).toBeVisible()
  await page.setViewportSize({ width: row.width + 120, height: row.height })
  await state('native width resize recalculates carwidth and wheel circumference')
  await page.setViewportSize({ width: row.width, height: row.height })
  await debug.uncheck()
  await page.mouse.wheel(0, -50000)
  const reset = await state('native top reset')
  expect(reset.ratio).toBe(0)
  await page.mouse.wheel(0, 720)
  await state('final native repeated scroll')
  row.check =
    'originalCSS-normalizedscroll-cartranslate-roadlength-and-two-wheels-rotation-distance-overPIcircumference-nativewheel-intermediate-end-reverse-top-repeat-exactmatrixcosSin-check-native-debug-ruler-and-widthresize-minviewportThird600;independent3CSSpropertynativebridge-notgenericKICSS-recovery-ownbrandfreecar-andrimSVG-noexternalresources'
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
  await Promise.all([worker(), worker()])
  report.complete = true
  report.passed = report.items.filter((item) => item.passed).length
  await writeFile(
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V124' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V124:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
