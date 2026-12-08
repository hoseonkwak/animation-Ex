/* global console, document, innerWidth, getComputedStyle, DOMMatrix, scrollY */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5461)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V128_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v128-preview'),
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
    sections = $('.content-section')
  row.assertions = []
  await expect(sections).toHaveCount(9)
  await expect($('.heading.splitting')).toHaveCount(9)
  async function metrics(index, label) {
    await page.waitForTimeout(180)
    const v = await sections.nth(index).evaluate((e) => {
      const s = getComputedStyle(e),
        visible = +s.getPropertyValue('--visible-y'),
        viewport = +s.getPropertyValue('--viewport-y'),
        figure = e.querySelector('.figure'),
        img = figure.querySelector('img'),
        m = new DOMMatrix(getComputedStyle(figure).transform),
        im = new DOMMatrix(getComputedStyle(img).transform),
        chars = [...e.querySelectorAll('.char')]
      return {
        visibleY: visible,
        viewportY: viewport,
        scale: m.a,
        imageInverseScale: im.a,
        overlay: +getComputedStyle(figure, '::before').opacity,
        paragraphOpacity: +getComputedStyle(e.querySelector('.paragraph')).opacity,
        sticky: getComputedStyle(figure).position,
        imageComplete: img.complete,
        naturalWidth: img.naturalWidth,
        chars: chars.map((c) => {
          const s = getComputedStyle(c)
          return {
            text: c.textContent,
            index: +s.getPropertyValue('--char-index'),
            total: +s.getPropertyValue('--char-total'),
            opacity: +s.opacity,
          }
        }),
      }
    })
    const clamp = (v) => Math.min(1, Math.max(0, v)),
      scale = 0.8 + 0.2 * 1.5 * v.visibleY
    expect(Math.abs(v.scale - scale)).toBeLessThan(0.001)
    expect(Math.abs(v.imageInverseScale - 1 / scale)).toBeLessThan(0.001)
    expect(Math.abs(v.overlay - v.visibleY)).toBeLessThan(0.001)
    expect(Math.abs(v.paragraphOpacity - clamp(1 + v.viewportY))).toBeLessThan(0.001)
    expect(v.sticky).toBe('sticky')
    expect(v.imageComplete).toBe(true)
    expect(v.naturalWidth).toBeGreaterThan(0)
    expect(v.chars.length).toBeGreaterThan(30)
    for (const c of v.chars)
      expect(Math.abs(c.opacity - clamp(1 + 1.5 * v.viewportY - c.index / c.total))).toBeLessThan(
        0.001,
      )
    row.assertions.push({ index, label, ...v })
    await capture(page, row)
    return v
  }
  async function wheelTo(index) {
    const b = await sections.nth(index).boundingBox()
    await page.mouse.move(row.width / 2, row.height * 0.5)
    await page.mouse.wheel(0, b.y - row.height * 0.15)
  }
  for (let i = 0; i < 9; i++) {
    await wheelTo(i)
    const a = await metrics(i, 'native section' + (i + 1) + ' entry')
    expect(a.visibleY).toBeGreaterThan(0)
    await page.mouse.wheel(0, row.height * 0.3)
    const b = await metrics(i, 'native section' + (i + 1) + ' deeper exactsourceCSSformula')
    expect(Math.abs(b.viewportY - a.viewportY)).toBeGreaterThan(0.05)
  }
  await page.mouse.wheel(0, -50000)
  await expect.poll(() => $('body').evaluate(() => scrollY)).toBe(0)
  await wheelTo(3)
  await metrics(3, 'native reverse then repeat section4')
  await page.setViewportSize({ width: row.width + 80, height: row.height })
  await metrics(3, 'native resize originalScrollOut recalculatesCSSprops')
  await page.setViewportSize({ width: row.width, height: row.height })
  await metrics(3, 'native restoredwidth same original formulas')
  row.check =
    'original9stickysections-nativewheel-entry-deeper-each-ScrollOut-visibleY-viewportY-exactscale0point8plus0point3visibleY-inverseimagescale-overlayopacity-visibleY-paragraphclamp1plusViewportY-allSplittingchars-clamp1plus1point5viewportY-minusindexOverTotal-stickyposition-nativeReverseTop-repeat-resize-localofficial222-and110-own9SVG-systemreadingfont-unbrandedintro-noexternalrequests'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V128' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V128:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
