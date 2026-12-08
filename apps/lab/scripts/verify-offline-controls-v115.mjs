/* global console, document, window, innerWidth, innerHeight, additionalY, imagesScrollerTrigger, offset, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5435)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V115_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v115-preview'),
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
  row.mobileDecorativeOverscanIntentionallyClipped = row.width < 769
  await expect($('.col')).toHaveCount(3)
  await expect($('.image')).toHaveCount(18)
  await expect($('.image img')).toHaveCount(18)
  expect(
    await $('.image img').evaluateAll((es) => es.every((e) => e.complete && e.naturalWidth > 0)),
  ).toBe(true)
  const versions = await $('body').evaluate(() => ({
    gsap: globalThis.gsap.version,
    scrollTrigger: globalThis.ScrollTrigger.version,
  }))
  expect(versions).toEqual({ gsap: '3.15.0', scrollTrigger: '3.15.0' })
  async function state() {
    return $('body').evaluate(() => ({
      scrollY: window.scrollY,
      additional: additionalY.val,
      offset,
      triggerProgress: imagesScrollerTrigger.progress,
      velocity: imagesScrollerTrigger.getVelocity(),
      columns: [...document.querySelectorAll('.col')].map((e) => ({
        halfHeight: e.clientHeight / 2,
        children: e.children.length,
        y: globalThis.gsap.getProperty(e.children[0], 'y'),
        duration: globalThis.gsap.getTweensOf(e.children[0])[0].duration(),
        repeat: globalThis.gsap.getTweensOf(e.children[0])[0].repeat(),
      })),
    }))
  }
  const before = await state()
  await page.waitForTimeout(450)
  const after = await state()
  for (let i = 0; i < 3; i++) {
    const a = before.columns[i],
      b = after.columns[i],
      range = b.halfHeight,
      raw = b.y - a.y,
      delta = ((((raw + range / 2) % range) + range) % range) - range / 2
    expect(b.children).toBe(6)
    expect(b.duration).toBe(20)
    expect(b.repeat).toBe(-1)
    if (i === 1) expect(delta).toBeGreaterThan(1)
    else expect(delta).toBeLessThan(-1)
    row.assertions.push({
      sourceObservation: 'original timed opposite image loop with six elements each',
      column: i,
      before: a,
      after: b,
      wrappedSignedDelta: delta,
    })
  }
  await capture(page, row)
  await page.mouse.move(25, 100)
  await page.mouse.wheel(0, 600)
  await expect.poll(() => $('body').evaluate(() => window.scrollY)).toBeGreaterThan(100)
  const down = await state()
  expect(down.additional).toBeLessThan(0)
  await capture(page, row)
  await page.waitForTimeout(850)
  expect(Math.abs((await state()).additional)).toBeLessThan(0.001)
  await page.mouse.wheel(0, -300)
  await expect.poll(() => $('body').evaluate(() => window.scrollY)).toBeLessThan(down.scrollY)
  const up = await state()
  expect(up.additional).toBeGreaterThan(0)
  row.assertions.push({
    actualNativeInput:
      'real native wheel down then up changes original velocity-driven additionalY sign/decay',
    down,
    up,
  })
  await capture(page, row)
  const candidate = await $('.col')
    .nth(1)
    .evaluate((e) =>
      [...e.children]
        .map((el, index) => {
          const b = el.getBoundingClientRect(),
            top = Math.max(80, b.top),
            bottom = Math.min(innerHeight - 80, b.bottom)
          return { index, x: b.x + b.width / 2, y: (top + bottom) / 2, height: bottom - top }
        })
        .find((p) => p.height > 50),
    )
  expect(candidate).toBeTruthy()
  await page.mouse.move(Math.floor(candidate.x), Math.floor(candidate.y))
  await expect($('.col').nth(1).locator('.image').nth(candidate.index)).toHaveCSS(
    'filter',
    'saturate(1)',
  )
  row.assertions.push({
    actualNativeInput:
      'physical mouse into actually visible moving middle tile reveals original hover color',
    candidate,
  })
  await capture(page, row)
  row.check =
    'original3opposite-columns20second-repeat-infinite-modifier-loop18loaded-images6each-native-idle-signedwrapped-motion;actual-ScrollTrigger-wheel-down-up-velocity-additionalY-sign-and-decay-original-2000-3000-design-native-visible-moving-tile-hover-saturation;official315-own9SVG-elementtargets-only-no-original-photo-equivalence-local-intended-mobile-overscan'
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
  await Promise.all([worker(), worker()])
  report.complete = true
  report.passed = report.items.filter((item) => item.passed).length
  await writeFile(
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V115' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V115:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
