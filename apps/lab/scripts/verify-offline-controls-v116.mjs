/* global console, document, innerWidth, currentIndex, imgArray, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5437)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V116_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v116-preview'),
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
  await expect($('.gallery__item__img')).toHaveCount(5)
  await expect
    .poll(() =>
      $('.gallery__item__img').evaluateAll((es) =>
        es.every((e) => e.complete && e.naturalWidth > 0),
      ),
    )
    .toBe(true)
  await expect($('#js-item-signal')).toHaveCount(1)
  async function state(count, label) {
    await page.waitForTimeout(230)
    const state = await $('#js-gallery').evaluate((e) => ({
      currentIndex,
      array: [...imgArray],
      hasImgs: e.classList.contains('has-imgs'),
      visible: [...e.querySelectorAll('figure')]
        .filter((e) => getComputedStyle(e).visibility !== 'hidden')
        .map((el) => {
          const b = el.getBoundingClientRect()
          return { id: el.id, left: b.left, top: b.top, right: b.right, bottom: b.bottom }
        }),
      signal: !!document.getElementById('js-item-signal'),
    }))
    expect(state.visible).toHaveLength(count)
    expect(state.visible.map((x) => x.id)).toEqual(
      Array.from({ length: count }, (_, i) => 'js-item-0' + (i + 1)),
    )
    for (const box of state.visible) {
      expect(box.left).toBeGreaterThanOrEqual(-1)
      expect(box.right).toBeLessThanOrEqual(row.width + 2)
      expect(box.top).toBeGreaterThanOrEqual(-1)
      expect(box.bottom).toBeLessThanOrEqual(row.height + 2)
    }
    row.assertions.push({ actualNativeInput: label, ...state })
    await capture(page, row)
  }
  await state(5, 'initial original5images plussignal')
  const expected = [5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0, 1, 2]
  for (let step = 0; step < expected.length; step++) {
    if (step % 3 === 0) await page.mouse.click(8, 8)
    else {
      await $('#js-gallery').focus()
      await page.keyboard.press(step % 3 === 1 ? 'Enter' : ' ')
    }
    await state(
      expected[step],
      'real gallery ' +
        (step % 3 === 0 ? 'pointer' : step % 3 === 1 ? 'Enter' : 'Space') +
        ' cycle step' +
        (step + 1),
    )
    await expect($('#js-item-signal')).toHaveCount(0)
  }
  await page.setViewportSize({ width: row.width - 32, height: row.height - 40 })
  await page.waitForTimeout(300)
  const resized = await $('figure:not(.is-hidden)').evaluateAll((es) =>
    es.map((e) => {
      const b = e.getBoundingClientRect()
      return { left: b.left, top: b.top, right: b.right, bottom: b.bottom }
    }),
  )
  expect(
    resized.every(
      (b) => b.left >= 0 && b.top >= 0 && b.right <= row.width - 30 && b.bottom <= row.height - 38,
    ),
  ).toBe(true)
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(300)
  row.assertions.push({
    actualNativeInput: 'native resize repositions remaining original figures',
    resized,
  })
  await state(2, 'final visible images after original randomposition resize')
  row.check =
    'original5image-hide-all-then-show-first-to-last-repeat-sequence18actual-pointer-Enter-Space-clicks-signal-removed-once-actual-visibleIDs-and-viewportpositions-not-counter-only-no-RNGoverride;own5sampleSVG-stableintrinsic-ratio-native-resize-repositions-visible'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V116' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V116:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
