/* global console, document, innerWidth, getComputedStyle, Vue, innerHeight, scrollY */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5459)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V127_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v127-preview'),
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
    blocks = $('.mondrian__block')
  row.assertions = []
  await expect(blocks).toHaveCount(5)
  async function state(label) {
    await page.waitForTimeout(750)
    const v = await $('.mondrian').evaluate((e) => ({
      vue: Vue.version,
      compilerPresent: typeof Vue.compile,
      columns: getComputedStyle(e).gridTemplateColumns,
      autoFlow: getComputedStyle(e).gridAutoFlow,
      scrollY: scrollY,
      documentHeight: document.documentElement.scrollHeight,
      viewport: innerHeight,
      blocks: [...e.children].map((b) => {
        const i = b.querySelector('img'),
          s = getComputedStyle(b)
        return {
          row: +s.getPropertyValue('--row'),
          col: +s.getPropertyValue('--col'),
          hue: +s.getPropertyValue('--hue'),
          source: i.src,
          naturalWidth: i.naturalWidth,
          naturalHeight: i.naturalHeight,
          complete: i.complete,
          matrix: s.transform,
          box: { width: b.getBoundingClientRect().width, height: b.getBoundingClientRect().height },
        }
      }),
    }))
    expect(v.vue).toBe('2.6.11')
    expect(v.compilerPresent).toBe('undefined')
    expect(v.autoFlow).toBe('dense')
    expect(v.columns.split(' ').length).toBe(5)
    for (const b of v.blocks) {
      expect([1, 2, 3]).toContain(b.row)
      expect([1, 2, 3]).toContain(b.col)
      expect([354, 105, 211, 51]).toContain(b.hue)
      expect(b.complete).toBe(true)
      expect(b.naturalWidth).toBe(b.col * 100)
      expect(b.naturalHeight).toBe(b.row * 100)
      expect(b.box.width).toBeGreaterThan(0)
      expect(b.box.height).toBeGreaterThan(0)
      expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(b.matrix)
    }
    row.assertions.push({ label, ...v })
    await capture(page, row)
    return v
  }
  const first = await state('original initial5 randomspans1to2 mount compiledrender runtimeonly')
  for (const b of first.blocks) {
    expect(b.row).toBeLessThanOrEqual(2)
    expect(b.col).toBeLessThanOrEqual(2)
  }
  let count = 5
  for (let i = 0; i < 4; i++) {
    await page.mouse.move(row.width / 2, row.height / 2)
    await page.mouse.wheel(0, 20000)
    await expect.poll(() => blocks.count()).toBeGreaterThan(count)
    const next = await state(
      'native bottom IntersectionObserver entered appends batch5 #' + (i + 1),
    )
    expect(next.blocks.length % 5).toBe(0)
    expect(next.blocks.length).toBe(count + 5)
    expect(next.blocks.slice(0, 5).map((b) => b.source)).toEqual(first.blocks.map((b) => b.source))
    count = next.blocks.length
  }
  await page.mouse.wheel(0, -50000)
  await state('native returntop doesnotappend on observerexit')
  await expect(blocks).toHaveCount(count)
  await page.setViewportSize({ width: row.width + 80, height: row.height })
  await state('native resize same originalblocks and images')
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.mouse.move(row.width / 2, row.height / 2)
  await page.mouse.wheel(0, 30000)
  await expect.poll(() => blocks.count()).toBeGreaterThan(count)
  await state('native final newbatch aftertop andresize')
  row.check =
    'actual-source-Vue2-precompiled-Mondrian-not-collectedGSAPtitle-original-random5batch-1to2initialspan-1to3nextspan-4sourcehues-dense5columns-CSSscaleIn-actualnativebottomscroll-IntersectionObserver-onlyentry-appends5-fourbatches-prefixoldimagesretained-reverseTop-noappend-resize-repeat-ownSVGnaturalDimensionsmatchspans-runtimeonly2611-noeval-noRNGclockoverride-noVirtualDOMrecyclingclaim'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V127' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V127:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
