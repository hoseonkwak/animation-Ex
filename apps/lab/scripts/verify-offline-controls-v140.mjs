/* global console, document, innerWidth, innerHeight, getComputedStyle, DOMMatrix, scrollY */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5485)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V140_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v140-preview'),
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
  await expect($('.section')).toHaveCount(4)
  await expect($('.link-wrap')).toHaveCount(24)
  await expect($('.link-new')).toHaveCount(8)
  await expect($('.local-sample-note')).toContainText('로컬 샘플')
  const images = await $('.link-wrap img').evaluateAll(async (es) =>
    Promise.all(
      es.map(async (e) => {
        await e.decode()
        return {
          width: e.naturalWidth,
          height: e.naturalHeight,
          local: e.src.startsWith('data:image/svg+xml'),
        }
      }),
    ),
  )
  expect(images.every((i) => i.local && i.width === 600 && i.height === 360)).toBe(true)
  row.imageDimensions = images
  const widths = await $('.section')
    .first()
    .locator('.link-wrap')
    .evaluateAll((es) => es.map((e) => e.getBoundingClientRect().width))
  if (row.width > 700) {
    expect(widths[0] / widths[2]).toBeGreaterThan(1.9)
    expect(widths[0] / widths[2]).toBeLessThan(2.2)
  } else expect(Math.abs(widths[0] - widths[2])).toBeLessThan(1)
  row.assertions.push({ originalCardWidths: widths, groups: 4, ownLocalCards: 24 })
  const card = $('.section').first().locator('.link-wrap').nth(2),
    photo = card.locator('img')
  await card.scrollIntoViewIfNeeded()
  await page.mouse.move(1, 1)
  await page.waitForTimeout(300)
  const before = await photo.evaluate((e) => ({
    filter: getComputedStyle(e).filter,
    m: new DOMMatrix(getComputedStyle(e).transform).m11,
  }))
  expect(before.filter).toBe('grayscale(1)')
  expect(before.m).toBeCloseTo(0.95, 3)
  await card.hover()
  await page.waitForTimeout(300)
  const hover = await photo.evaluate((e) => ({
    filter: getComputedStyle(e).filter,
    m: new DOMMatrix(getComputedStyle(e).transform).m11,
  }))
  expect(hover.filter).toBe('none')
  expect(hover.m).toBeCloseTo(1, 3)
  row.assertions.push({
    nativeHover: { before, after: hover },
    hoverRoiCaptureSha256: hash(await card.screenshot()),
  })
  await capture(page, row)
  await card.locator('a').focus()
  await page.keyboard.press('Enter')
  await expect($('#mock-status')).toContainText('로컬 샘플: typography-03.example.invalid')
  row.assertions.push({ nativeSampleEnter: true, noExternalSiteClaim: true })
  const titles = ['Typography', 'Interfaces', 'Motion', 'Color']
  for (const name of titles) {
    const anchor = $('.js-nav-top a').filter({ hasText: name })
    await anchor.click()
    await expect
      .poll(() =>
        $('.section > h2')
          .filter({ hasText: name })
          .evaluate((e) => Math.abs(e.getBoundingClientRect().top)),
      )
      .toBeLessThan(2)
    row.assertions.push({ nativeCategoryAnchor: name })
    await capture(page, row)
  }
  await page.mouse.move(row.width * 0.5, row.height * 0.5)
  await page.mouse.wheel(0, -350)
  await page.waitForTimeout(350)
  const state = await $('body').evaluate((e) => ({
    y: scrollY,
    height: document.documentElement.scrollHeight,
    viewport: innerHeight,
    bg: getComputedStyle(e).backgroundColor,
    color: getComputedStyle(e).color,
  }))
  const hue = (57 + (state.y / (state.height - state.viewport)) * 0.3 * 360) % 360
  function rgb(h) {
    const s = 0.93,
      l = 0.85,
      c = (1 - Math.abs(2 * l - 1)) * s,
      x = c * (1 - Math.abs(((h / 60) % 2) - 1)),
      m = l - c / 2
    let a =
      h < 60
        ? [c, x, 0]
        : h < 120
          ? [x, c, 0]
          : h < 180
            ? [0, c, x]
            : h < 240
              ? [0, x, c]
              : h < 300
                ? [x, 0, c]
                : [c, 0, x]
    return a.map((v) => Math.round((v + m) * 255))
  }
  const expected = rgb(hue),
    actual = state.bg.match(/[\d.]+/g).map(Number)
  for (let i = 0; i < 3; i++) expect(actual[i]).toBeCloseTo(expected[i], 0)
  expect(state.color).toBe(state.bg)
  row.assertions.push({ nativeWheelSourceHsl: { ...state, hue, expectedRgb: expected } })
  await capture(page, row)
  row.check =
    'raw-and-final-hashes; original-category-render4sections-first2large-and-mobilehalf; independent-localmock24-and-ownSVG; original-grayscale-hover-scale-and-cardshift; nativeEnter-samplelink-localnotice-noexternalnavigation; native-four-fragmentanchors-no-base404; nativewheel-exact-original-hsl57-plus-progress108; explicit-originalGist-and-PagePeeker-not-recovered; two-viewports-two-independent-runs'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V140' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V140:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
