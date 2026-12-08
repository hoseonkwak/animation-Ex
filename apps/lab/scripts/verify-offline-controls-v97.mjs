/* global console, document, window, innerWidth, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5399)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V97_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v97-preview'),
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
report.authoredSampleContracts = []
for (const plan of plans) {
  const contract = plan.offlineControlsRepairV65.authoredRuntimeSource
  const bytes = await readFile('apps/lab/' + contract.path)
  expect(hash(bytes)).toBe(contract.sha256)
  const { mountCodeSampleSceneV97 } = await import('./reconstruction-controls-canvas-scene-v97.mjs')
  const serialized = mountCodeSampleSceneV97.toString()
  expect(hash(serialized)).toBe(contract.serializedFunctionSha256)
  const item = catalog[plan.slug],
    html = await readFile(
      stage + '/runtime/' + plan.slug + '/' + item.version + '/index.html',
      'utf8',
    )
  expect(html.includes(serialized)).toBe(true)
  expect(plan.originalMediaRecovered).toBe(false)
  report.authoredSampleContracts.push({
    slug: plan.slug,
    ...contract,
    originalMediaRecovered: false,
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
    canvas = $('canvas.intro-video'),
    toggle = $('.code-sample-controls-v97 button')
  row.assertions = []
  row.originalMediaRecovered = false
  row.audioBehaviorVerified = false
  await expect($('video,iframe,audio')).toHaveCount(0)
  await expect($('.code-sample-controls-v97')).toContainText('코드로 그린 샘플 · 음원 없음')
  async function snapshot() {
    return canvas.evaluate((e) => {
      const api = e.codeSampleScene,
        c = e.getContext('2d'),
        w = e.width,
        h = e.height,
        data = c.getImageData(
          Math.floor(w * 0.2),
          Math.floor(h * 0.2),
          Math.max(1, Math.floor(w * 0.6)),
          Math.max(1, Math.floor(h * 0.55)),
        ).data
      let digest = 2166136261
      for (let i = 0; i < data.length; i += 17) digest = Math.imul(digest ^ data[i], 16777619)
      return {
        time: api.time,
        frames: api.frames,
        paused: api.paused,
        scenePixelFingerprint: (digest >>> 0).toString(16),
        width: w,
        height: h,
      }
    })
  }
  async function playing(label) {
    const before = await snapshot()
    await page.waitForTimeout(420)
    const after = await snapshot()
    expect(after.paused).toBe(false)
    expect(after.time).toBeGreaterThan(before.time)
    expect(after.frames).toBeGreaterThan(before.frames)
    expect(after.scenePixelFingerprint).not.toBe(before.scenePixelFingerprint)
    row.assertions.push({ actualNativeInput: label, before, after, sourceScenePixelsChanged: true })
    await capture(page, row)
  }
  async function paused(label) {
    await page.waitForTimeout(120)
    const before = await snapshot()
    await page.waitForTimeout(420)
    const after = await snapshot()
    expect(after.paused).toBe(true)
    expect(after.time).toBe(before.time)
    expect(after.frames).toBe(before.frames)
    expect(after.scenePixelFingerprint).toBe(before.scenePixelFingerprint)
    row.assertions.push({ actualNativeInput: label, before, after, actualSceneFrozen: true })
    await capture(page, row)
  }
  await playing('initial original autoplay replacement actual Canvas sample')
  await toggle.click()
  await paused('native sample pause')
  await toggle.click()
  await playing('native sample resume')
  const threshold = await $('.intro').evaluate((e) => e.getBoundingClientRect().height)
  await page.mouse.move(70, 150)
  await page.mouse.wheel(0, threshold + 350)
  await expect($('.popout-video')).toHaveClass(/--popout/)
  await page.waitForTimeout(700)
  const bounds = await $('.popout-video').boundingBox()
  expect(bounds.y).toBeCloseTo(0, 0)
  expect(bounds.width).toBeLessThanOrEqual(Math.min(450, row.width) + 1)
  await playing('native wheel opens original sticky popout')
  await $('.popout-video').hover()
  await $('.close-video').click()
  await expect($('.popout-video')).not.toHaveClass(/--popout/)
  await paused('original native close pauses actual sample')
  await page.mouse.move(70, 200)
  await page.mouse.wheel(0, 700)
  await page.waitForTimeout(250)
  await expect($('.popout-video')).not.toHaveClass(/--popout/)
  await page.mouse.wheel(0, -20000)
  await expect.poll(() => $('body').evaluate(() => window.scrollY)).toBe(0)
  await toggle.click()
  await playing('return top resets original popout permission and native sample resume')
  await page.mouse.move(70, 150)
  await page.mouse.wheel(0, threshold + 350)
  await expect($('.popout-video')).toHaveClass(/--popout/)
  await page.waitForTimeout(650)
  await $('.close-video').focus()
  await page.keyboard.press('Enter')
  await paused('original close keyboard Enter repeat')
  await expect($('.popout-video')).not.toHaveClass(/--popout/)
  row.check =
    'original-sticky-scroll-threshold-popout-native-close-reopen-after-top-and-keyboard-close;independent-code-drawn-canvas-sample-autoplay-play-pause-resume-real-frames-time-central-scene-pixels;no-original-MP4-YouTube-audio-recovery'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V97' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V97:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
