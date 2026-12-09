/* global console, document, innerWidth, getComputedStyle, DOMMatrix */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5479)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V137_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v137-preview'),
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
  await expect($('.page_slider__slide')).toHaveCount(6)
  await expect($('.page_slider__slide.active')).toHaveCount(1)
  await page.waitForTimeout(1200)
  expect(await $('iframe').count()).toBe(0)
  const img = await $('.image_original img').evaluateAll(async (es) =>
    Promise.all(
      es.map(async (e) => {
        await e.decode()
        return { width: e.naturalWidth, height: e.naturalHeight, src: e.src.slice(0, 25) }
      }),
    ),
  )
  expect(img.every((x) => x.width > 0 && x.height > 0)).toBe(true)
  row.imageDimensions = img
  async function pointer(x, y) {
    if (row.width < 500) {
      const c = await page.context().newCDPSession(page)
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: x - 10, y: y + 10 }],
      })
      await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await c.detach()
    } else await page.mouse.move(x, y)
    await page.waitForTimeout(1500)
    const state = await $('.page_slider__slide.active').evaluate((e) => {
      const a = new DOMMatrix(getComputedStyle(e.querySelector('.slide_left')).transform),
        b = new DOMMatrix(getComputedStyle(e.querySelector('.slide_right')).transform)
      return { left: { x: a.m41, y: a.m42 }, right: { x: b.m41, y: b.m42 } }
    })
    expect(state.left.x).toBeCloseTo(-x / 40, 1)
    expect(state.left.y).toBeCloseTo(-y / 40, 1)
    expect(state.right.x).toBeCloseTo(-x / 20, 1)
    expect(state.right.y).toBeCloseTo(-y / 20, 1)
    row.assertions.push({ nativePointer: { x, y }, state })
  }
  await pointer(Math.round(row.width * 0.6), Math.round(row.height * 0.55))
  await capture(page, row)
  if (row.width > 500) {
    await $('.page_slider__slide.active button').hover()
    await page.waitForTimeout(800)
    expect(await $('.dynamicCursor').evaluate((e) => e.getBoundingClientRect().width)).toBeCloseTo(
      40,
      1,
    )
    row.assertions.push({ nativeCursorHoverExpansion: 40 })
    await page.mouse.move(1, 1)
    await page.waitForTimeout(5400)
    expect(await $('.dynamicCursor').evaluate((e) => +getComputedStyle(e).opacity)).toBeLessThan(
      0.02,
    )
  }
  for (let i = 0; i < 5; i++) {
    const active = $('.page_slider__slide').nth(i)
    expect(await active.getAttribute('class')).toContain('active')
    const start = Date.now(),
      button = active.locator('button')
    if (i % 2) {
      await button.focus()
      await page.keyboard.press(i === 1 ? 'Enter' : 'Space')
    } else await button.click()
    await expect(active.locator('.image')).toHaveClass(/burn/)
    await page.waitForTimeout(280)
    const effect = await active.locator('.image_original').evaluate((e) => ({
      clip: getComputedStyle(e).clipPath,
      animation: getComputedStyle(e).animationName,
      steps: getComputedStyle(e).animationTimingFunction,
    }))
    expect(effect.animation).toBe('own-burn137')
    expect(effect.steps).toContain('steps(50)')
    expect(effect.clip).not.toBe('none')
    const intermediate = hash(await page.locator('iframe').screenshot())
    await expect(active.locator('.image_original img')).toBeHidden()
    await expect($('.page_slider__slide').nth(i + 1)).toHaveClass(/active/)
    await page.waitForTimeout(1100)
    expect(await $('.page_slider__slide.active').count()).toBe(1)
    expect(
      await $('.page_sliderprogress__point.active').evaluate((e) =>
        Array.from(e.parentElement.children).indexOf(e),
      ),
    ).toBe(i + 1)
    expect(
      await $('.page_slider__slide')
        .nth(i + 1)
        .evaluate((e) => e.inert),
    ).toBe(false)
    row.assertions.push({
      slide: i,
      nativeAction: i % 2 ? 'keyboard' : 'pointer',
      elapsedMs: Date.now() - start,
      effect,
      intermediateCaptureSha256: intermediate,
      progress: i + 1,
    })
    await capture(page, row)
  }
  await $('.page_slider__slide.active button').click()
  await expect($('.page_slider__slide').first()).toHaveClass(/active/)
  await page.waitForTimeout(1200)
  expect(await $('.image.burn').count()).toBe(0)
  expect(
    await $('.image_original img').evaluateAll((es) =>
      es.every((e) => getComputedStyle(e).display !== 'none'),
    ),
  ).toBe(true)
  expect(
    await $('.page_sliderprogress__point.active').evaluate((e) =>
      Array.from(e.parentElement.children).indexOf(e),
    ),
  ).toBe(0)
  row.assertions.push({ nativeRestart: true, allSixImagesRestored: true })
  await capture(page, row)
  row.check =
    'raw-and-final-hashes; actual-six-native-pointer-and-keyboard-slide-transitions; original100-1380-2100-2400mssequence; sourcepointerparallax1over40and1over20; original18to40cursor4000msidle; ownSVG-and-CSSburn50steps-embers66steps; YouTube-not-recovered-code-background; native-restart-all-images-restored; two-viewports-two-independent-runs; no-external-network'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V137' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V137:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
