/* global console, document, window, innerWidth, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5429)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V112_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v112-preview'),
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
    cards = $('.card')
  row.assertions = []
  row.sourceCardCaptures = []
  await expect(cards).toHaveCount(3)
  for (let index = 0; index < 3; index++) {
    const card = cards.nth(index)
    await card.scrollIntoViewIfNeeded()
    const alpha = await card.locator('.cutout').evaluate(async (e) => {
      const image = new document.defaultView.Image(),
        source = getComputedStyle(e).getPropertyValue('--url').trim()
      image.src = source
        .slice(4, -1)
        .trim()
        .replace(/^['"]|['"]$/g, '')
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const c = canvas.getContext('2d')
      c.drawImage(image, 0, 0)
      return {
        cornerAlpha: c.getImageData(0, 0, 1, 1).data[3],
        centerAlpha: c.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3],
        width: canvas.width,
        height: canvas.height,
      }
    })
    expect(alpha.cornerAlpha).toBe(0)
    expect(alpha.centerAlpha).toBe(255)
    row.assertions.push({
      sourceObservation: 'independently drawn actual transparent cutout image pixels',
      index,
      ...alpha,
    })
    const snapshots = []
    for (const [px, py] of [
      [0.25, 0.3],
      [0.75, 0.7],
    ]) {
      const box = await card.boundingBox(),
        x = Math.floor(box.x + box.width * px),
        y = Math.floor(box.y + box.height * py),
        targetX = Math.max(-20, Math.min(20, ((x - (box.x + box.width / 2)) * 40) / box.width)),
        targetY = -Math.max(-20, Math.min(20, ((y - (box.y + box.height / 2)) * 40) / box.height))
      await page.mouse.move(x, y, { steps: 8 })
      await expect
        .poll(() =>
          card.evaluate((e) =>
            Math.abs(parseFloat(e.style.getPropertyValue('--rotateY')) - Number(e.dataset.rotateX)),
          ),
        )
        .toBeLessThan(0.12)
      await expect
        .poll(() =>
          card.evaluate((e) =>
            Math.abs(parseFloat(e.style.getPropertyValue('--rotateX')) - Number(e.dataset.rotateY)),
          ),
        )
        .toBeLessThan(0.12)
      const state = await card.evaluate((e) => {
        const get = (selector) =>
          new document.defaultView.DOMMatrix(getComputedStyle(e.querySelector(selector)).transform)
        return {
          targetX: +e.dataset.rotateX,
          targetY: +e.dataset.rotateY,
          actualX: parseFloat(e.style.getPropertyValue('--rotateY')),
          actualY: parseFloat(e.style.getPropertyValue('--rotateX')),
          shadowZ: get('.shadow').m43,
          backgroundZ: get('.background').m43,
          cutoutZ: get('.cutout').m43,
          contentZ: get('.content').m43,
          scrollY: window.scrollY,
        }
      })
      expect(state.targetX).toBeCloseTo(targetX, 2)
      expect(state.targetY).toBeCloseTo(targetY, 2)
      expect(state.shadowZ).toBeLessThan(state.backgroundZ)
      expect(state.backgroundZ).toBeLessThan(state.cutoutZ)
      expect(state.cutoutZ).toBeLessThan(state.contentZ)
      const captureSha = hash(await card.screenshot())
      snapshots.push(captureSha)
      row.sourceCardCaptures.push({
        index,
        nativePointer: { x, y },
        sha256: captureSha,
        sourceRegion: true,
      })
      row.assertions.push({
        actualNativeInput: 'actual pointer opposite card quadrant after native scrollIntoView',
        index,
        nativePointer: { x, y },
        expected: { targetX, targetY },
        ...state,
      })
      await capture(page, row)
    }
    expect(snapshots[0]).not.toBe(snapshots[1])
    await page.mouse.move(8, 8)
    await expect
      .poll(() =>
        card.evaluate((e) =>
          Math.max(
            Math.abs(parseFloat(e.style.getPropertyValue('--rotateX'))),
            Math.abs(parseFloat(e.style.getPropertyValue('--rotateY'))),
          ),
        ),
      )
      .toBeLessThan(0.12)
    row.assertions.push({
      actualNativeInput: 'actual card leave restores both targets/lerp',
      index,
    })
    await capture(page, row)
  }
  const final = cards.first()
  await final.scrollIntoViewIfNeeded()
  const box = await final.boundingBox()
  await page.mouse.move(Math.floor(box.x + box.width * 0.7), Math.floor(box.y + box.height * 0.35))
  await page.waitForTimeout(1000)
  await capture(page, row)
  row.check =
    'original3cards-angle20-remap-clamp-lerp005-60Hz-each-real-pointer-opposite-quadrants-after-nativescroll-client-coordinate-fix-leave-restores;source-only-cardPNG-change-actual-transparent-cutout-alpha0outside255foreground-and-shadowZless-background0-less-cutout64-less-content96-independent-themed-SVG-no-original-image-equivalence'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V112' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V112:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
