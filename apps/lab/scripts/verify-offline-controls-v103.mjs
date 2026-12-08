/* global console, document, innerWidth, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5411)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V103_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v103-preview'),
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
    canvas = $('canvas')
  row.assertions = []
  row.originalMediaRecovered = false
  row.audioBehaviorVerified = false
  await expect($('video,iframe,audio')).toHaveCount(0)
  await expect($('.sample-notice')).toContainText('자체 샘플 · 음원 없음')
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
  const button = $('.play-button')
  async function originalState() {
    return $('body').evaluate(() => ({
      scale: globalThis.gsap.getProperty('.play-perspective', 'scaleX'),
      triangleScale: globalThis.gsap.getProperty('.play-triangle', 'scaleX'),
      rotationY: globalThis.gsap.getProperty('.play-triangle', 'rotationY'),
      circleRotation: globalThis.gsap.getProperty('.play-circle-01', 'rotation'),
      circleStroke: getComputedStyle(document.querySelector('.play-circle-01')).strokeDasharray,
      videoOpacity: getComputedStyle(document.querySelector('.play-video')).opacity,
    }))
  }
  const initial = await originalState()
  expect(initial.scale).toBeCloseTo(0.175, 3)
  expect(initial.triangleScale).toBeCloseTo(2, 3)
  expect(initial.rotationY).toBeCloseTo(10, 3)
  await button.hover()
  await page.waitForTimeout(850)
  const hover = await originalState()
  expect(hover.circleRotation).toBeGreaterThan(initial.circleRotation + 300)
  await page.mouse.move(5, 5)
  await page.waitForTimeout(850)
  const leave = await originalState()
  expect(leave.circleRotation).toBeCloseTo(initial.circleRotation, 1)
  row.assertions.push({
    actualNativeInput: 'original native circle hover/leave',
    initial,
    hover,
    leave,
  })
  async function opened(label) {
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect($('.play-video')).toHaveCSS('opacity', '1')
    await page.waitForTimeout(300)
    const state = await originalState()
    expect(state.scale).toBeCloseTo(1, 3)
    expect(state.triangleScale).toBeCloseTo(1, 3)
    expect(state.rotationY).toBeCloseTo(0, 3)
    const box = await canvas.boundingBox()
    expect(box.x).toBeGreaterThanOrEqual(-2)
    expect(box.x + box.width).toBeLessThanOrEqual(row.width + 2)
    expect(box.width / box.height).toBeCloseTo(1.5, 2)
    row.assertions.push({ actualNativeInput: label, state, canvas: box })
    await playing(label)
  }
  async function closed(label) {
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect($('.play-video')).toHaveCSS('opacity', '0')
    await page.waitForTimeout(400)
    const state = await originalState()
    expect(state.scale).toBeCloseTo(0.175, 3)
    expect(state.triangleScale).toBeCloseTo(2, 3)
    expect(state.rotationY).toBeCloseTo(10, 3)
    row.assertions.push({ actualNativeInput: label, state })
    await paused(label)
  }
  await button.click()
  await opened('original icon native pointer expands perspective and actual own sample')
  await $('.play-close').click()
  await closed('original native close reverses timeline and actual sample pauses')
  await button.focus()
  await page.keyboard.press('Enter')
  await opened('related Enter invokes same original timeline')
  await page.mouse.click(8, 8)
  await closed('original native backdrop closes')
  await button.focus()
  await page.keyboard.press(' ')
  await opened('related Space repeats same original timeline')
  row.check =
    'original-circle-hover-rotation-reverse-stroke-perspective175-to1-triangle-scale2-to1-rotationY10-to0-backdrop-close-fade-timeline-native-pointer-Enter-Space;responsive3to2-canvas-own-real-play-pause-central-pixels-time-frames;official315-EasePack-no-YouTube-audio-recovery'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V103' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V103:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
