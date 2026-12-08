/* global console, document, innerWidth, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5395)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V95_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v95-preview'),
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
  if (row.slug.includes('75tv')) {
    await expect($('li')).toHaveCount(12)
    const tile = $('li').first()
    await tile.scrollIntoViewIfNeeded()
    const box = await tile.boundingBox(),
      cx = box.x + box.width / 2,
      cy = box.y + box.height / 2,
      cases = [
        ['top', { x: cx, y: box.y - 4 }, { x: cx, y: box.y + 4 }],
        ['right', { x: box.x + box.width + 4, y: cy }, { x: box.x + box.width - 4, y: cy }],
        ['bottom', { x: cx, y: box.y + box.height + 4 }, { x: cx, y: box.y + box.height - 4 }],
        ['left', { x: box.x - 4, y: cy }, { x: box.x + 4, y: cy }],
      ]
    for (const [name, out, inside] of cases) {
      await page.mouse.move(out.x, out.y)
      await page.mouse.move(inside.x, inside.y)
      await expect(tile).toHaveClass('in-' + name)
      await expect(tile.locator('.info')).toHaveCSS('animation-name', 'in-' + name)
      await page.waitForTimeout(380)
      await expect(tile.locator('.info')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
      row.assertions.push({
        nativeEntry: name,
        inClass: await tile.getAttribute('class'),
        sourceTileCaptureSha256: hash(await tile.screenshot()),
      })
      await capture(page, row)
      await page.mouse.move(out.x, out.y)
      await expect(tile).toHaveClass('out-' + name)
      await expect(tile.locator('.info')).toHaveCSS('animation-name', 'out-' + name)
      await page.waitForTimeout(380)
      await capture(page, row)
    }
    for (let i = 0; i < 12; i++) {
      const current = $('li').nth(i)
      await current.scrollIntoViewIfNeeded()
      const b = await current.boundingBox()
      await page.mouse.move(b.x + b.width / 2, b.y - 4)
      await page.mouse.move(b.x + b.width / 2, b.y + 4)
      await expect(current).toHaveClass('in-top')
      row.assertions.push({ allTilesNativeEntry: i, passed: true })
      await page.mouse.move(b.x + b.width / 2, b.y - 4)
    }
    await $('li').last().hover()
    await page.waitForTimeout(380)
    await capture(page, row)
    row.check =
      'original12-direction-aware-native-grid-all-four-in-out-class-keyframe-3D-planes-all12-bound-handlers-actual-pointer-after-scroll-responsive-concise-sample'
  } else {
    const radio = (n) => $('[id="component@profile-card-radio-' + n + '"]'),
      card = (n) => $('[id="component@profile-card-' + n + '"]'),
      label = (n) => $('[for="component@profile-card-radio-' + n + '"]')
    await page.waitForTimeout(3300)
    await expect(radio(2)).toBeChecked()
    for (const [n, input] of [
      [1, 'pointer'],
      [2, 'pointer'],
      [1, 'Space'],
      [2, 'Enter'],
      [1, 'pointer-repeat'],
    ]) {
      if (input.startsWith('pointer')) await label(n).click()
      else {
        await label(n).focus()
        await page.keyboard.press(input)
      }
      await expect(radio(n)).toBeChecked()
      await expect(radio(n === 1 ? 2 : 1)).not.toBeChecked()
      await expect(card(n)).toHaveCSS('animation-name', 'primary')
      await capture(page, row)
      await page.waitForTimeout(3200)
      await expect(card(n)).toHaveCSS('opacity', '0.6')
      await expect(card(n)).toHaveCSS('left', '50px')
      await expect(card(n)).toHaveCSS('top', '24px')
      const front = card(n === 1 ? 2 : 1)
      await expect(front).toHaveCSS('opacity', '1')
      const bounds = await front.evaluate((e) => ({
        x: e.getBoundingClientRect().x,
        right: e.getBoundingClientRect().right,
        articleHeight: e.querySelector('article').clientHeight,
        articleScrollHeight: e.querySelector('article').scrollHeight,
      }))
      expect(bounds.x).toBeGreaterThanOrEqual(0)
      expect(bounds.right).toBeLessThanOrEqual(row.width)
      expect(bounds.articleScrollHeight).toBeLessThanOrEqual(bounds.articleHeight + 2)
      row.assertions.push({
        nativeInput: input,
        checked: n,
        originalCssPrimary: true,
        behindOpacity: 0.6,
        left: 50,
        top: 24,
        actualFrontBounds: bounds,
      })
      await capture(page, row)
    }
    row.intentionalClippedMotion =
      'Original outgoing primary card crosses local container, which clips that animation; actual front-card leaves and all text remain within viewport, no page-level clipping shortcut.'
    row.check =
      'original-native-radio-two-card-fluent-primary-keyframe-click-space-enter-repeat-checked-exclusive-behind-left50-top24-opacity06-delay-front-readable-local-stackclip-own-background-avatar-glyphs-not-message-payment'
  }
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V95' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V95:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
