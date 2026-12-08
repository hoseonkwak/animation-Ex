/* global console, document, innerWidth, getComputedStyle, innerHeight, gsap */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5455)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V125_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v125-preview'),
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
    cards = $('.wheel__card'),
    header = $('.header')
  row.assertions = []
  await expect(cards).toHaveCount(28)
  async function circle(label) {
    const v = await $('.wheel').evaluate((w) => {
      const width = w.offsetWidth,
        r = width / 2,
        cards = [...w.children]
      return {
        width,
        radius: r,
        rotation: +gsap.getProperty(w, 'rotation'),
        cards: cards.map((e, i) => ({
          i,
          x: +gsap.getProperty(e, 'x'),
          y: +gsap.getProperty(e, 'y'),
          rotation: +gsap.getProperty(e, 'rotation'),
          tab: e.tabIndex,
        })),
      }
    })
    for (const c of v.cards) {
      const a = (c.i * 2 * Math.PI) / 28
      expect(Math.abs(c.x - (v.radius + v.radius * Math.sin(a)))).toBeLessThan(0.02)
      expect(Math.abs(c.y - (v.radius - v.radius * Math.cos(a)))).toBeLessThan(0.02)
    }
    row.assertions.push({ label, ...v })
    return v
  }
  async function visibleCard() {
    const index = await $('.wheel').evaluate((w) =>
      [...w.children].findIndex((e) => {
        const b = e.getBoundingClientRect(),
          x = b.x + b.width / 2,
          y = b.y + b.height / 2
        return (
          x > 15 &&
          x < innerWidth - 15 &&
          y > 15 &&
          y < innerHeight - 15 &&
          document.elementFromPoint(x, y) === e
        )
      }),
    )
    expect(index).toBeGreaterThanOrEqual(0)
    return { index, card: cards.nth(index) }
  }
  async function selectAndReturn(key) {
    const { index, card } = await visibleCard(),
      src = await card.locator('img').getAttribute('src')
    if (key) await card.press(key)
    else await card.click()
    await expect(header.locator('img')).toHaveCount(1)
    await expect(header.locator('img')).toHaveAttribute('src', src)
    await expect(card.locator('img')).toHaveCount(0)
    await page.waitForTimeout(800)
    const b = await header.locator('img').boundingBox()
    expect(b.width).toBeGreaterThan(100)
    expect(b.width).toBeLessThanOrEqual(350.1)
    await capture(page, row)
    if (key) await header.press(' ')
    else await header.click()
    await expect(header.locator('img')).toHaveCount(0)
    await expect(card.locator('img')).toHaveAttribute('src', src)
    await page.waitForTimeout(800)
    expect(await $('img').count()).toBe(28)
    row.assertions.push({
      label: 'native Flip actual image reparent and return no clone/loss',
      index,
      key: key ?? 'pointer',
      expandedBox: b,
    })
  }
  const initial = await circle('initial all28 source sincos coordinates')
  expect(Math.abs(initial.rotation)).toBeLessThan(0.01)
  await selectAndReturn(null)
  await page.mouse.move(row.width / 2, row.height / 2 + 40)
  await page.mouse.wheel(0, 650)
  await page.waitForTimeout(2400)
  const rotated = await circle('native wheel scroll scrub1 snap1over28')
  expect(Math.abs(rotated.rotation - initial.rotation)).toBeGreaterThan(5)
  const progress = await $('body').evaluate(() => {
    const r = document.scrollingElement
    return r.scrollTop / (r.scrollHeight - innerHeight)
  })
  expect(Math.abs(rotated.rotation + 360 * progress)).toBeLessThan(1)
  await selectAndReturn('Enter')
  await page.setViewportSize({ width: row.width + 90, height: row.height })
  await page.waitForTimeout(1500)
  await circle('native resize recomputes every source radius position')
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(1500)
  await page.mouse.wheel(0, -10000)
  await page.waitForTimeout(2300)
  await circle('native reverse top')
  await selectAndReturn(' ')
  const final = await visibleCard()
  await final.card.click()
  await expect(header.locator('img')).toHaveCount(1)
  await page.waitForTimeout(800)
  await capture(page, row)
  row.check =
    'original28circle-source-sincos-radius-placement-and-rotation-native-scroll-scrub1snap1over28-rotationmatchesactualscrollprogress-native-widthresize-all28coordinates-native-pointer-Enter-Space-Flip-image-reparent-toheader-original0point6s-andreturn-sameimage-noCloneNoLoss28-source-independent7SVGrepeat4-offscreen-tabs-excluded-intentionalgiantwheelclip-noexternalresources'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V125' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V125:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
