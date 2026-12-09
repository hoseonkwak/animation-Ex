/* global console, document, innerWidth, getComputedStyle, DOMMatrix, performance */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { mountCodeSampleSceneV97 } from './reconstruction-controls-canvas-scene-v97.mjs'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5473)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V134_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v134-preview'),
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
report.fontAndCanvasContracts = []
for (const plan of plans) {
  const r = plan.offlineControlsRepairV134,
    c = r.authoredCanvasRuntime
  expect(hash(await readFile('apps/lab/' + c.modulePath))).toBe(c.moduleSha256)
  expect(hash(mountCodeSampleSceneV97.toString())).toBe(c.serializedFunctionSha256)
  const item = catalog[plan.slug],
    html = await readFile(
      stage + '/runtime/' + plan.slug + '/' + item.version + '/index.html',
      'utf8',
    )
  expect(html).toContain(mountCodeSampleSceneV97.toString())
  expect(html).not.toContain('<video')
  expect(html).not.toContain('@font-face')
  for (const f of r.embeddedFontOmissions) {
    expect(item.files).not.toContain(f.path)
    let exists = true
    try {
      await readFile(stage + '/runtime/' + plan.slug + '/' + item.version + f.path)
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
      exists = false
    }
    expect(exists).toBe(false)
  }
  expect(
    hash(
      (await readFile('apps/lab/scripts/offline-controls-v65.mjs', 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    ),
  ).toBe(r.frozenV65PackagerSha256)
  report.fontAndCanvasContracts.push({
    slug: plan.slug,
    ...c,
    embeddedFontsWhollyOmitted: r.embeddedFontOmissions,
    physicallyBound: true,
    passed: true,
  })
}
const browser = await chromium.launch()
async function geometry(page, row) {
  const scope = page.frameLocator('iframe'),
    selectors = plans.find((p) => p.slug === row.slug).offlineControlsRepairV134.geometrySelectors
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
    slides = $('.velo-slide'),
    prev = $('.js-velo-slides-prev'),
    next = $('.js-velo-slides-next'),
    canvas = $('[data-own-velo-scene]')
  row.assertions = []
  await expect(slides).toHaveCount(3)
  async function index() {
    return slides.evaluateAll((es) => es.findIndex((e) => e.classList.contains('is-active')))
  }
  async function state(expected, label, settle = true) {
    await expect.poll(index).toBe(expected)
    if (settle) await page.waitForTimeout(2300)
    const v = await slides.nth(expected).evaluate((e) => ({
      title: e.querySelector('.velo-slide__title').textContent.trim(),
      bg: {
        scale: new DOMMatrix(getComputedStyle(e.querySelector('.velo-slide__bg')).transform).a,
        y: new DOMMatrix(getComputedStyle(e.querySelector('.velo-slide__bg')).transform).f,
      },
      opacity: +getComputedStyle(e).opacity,
      chars: [...e.querySelectorAll('.oh span')].map((s) => ({
        opacity: +getComputedStyle(s).opacity,
        translate: new DOMMatrix(getComputedStyle(s).transform).f,
      })),
      prevInactive: document.querySelector('.js-velo-slides-prev').classList.contains('inactive'),
      nextInactive: document.querySelector('.js-velo-slides-next').classList.contains('inactive'),
      canvas: {
        paused: document.querySelector('[data-own-velo-scene]').paused,
        time: document.querySelector('[data-own-velo-scene]').currentTime,
        frames: document.querySelector('[data-own-velo-scene]').codeSampleScene.frames,
      },
    }))
    if (settle) {
      expect(Math.abs(v.bg.scale - 1)).toBeLessThan(0.002)
      expect(Math.abs(v.bg.y)).toBeLessThan(0.1)
      for (const c of v.chars) {
        expect(c.opacity).toBe(1)
        expect(Math.abs(c.translate)).toBeLessThan(0.1)
      }
    }
    expect(v.prevInactive).toBe(expected === 0)
    expect(v.nextInactive).toBe(expected === 2)
    expect(v.canvas.paused).toBe(expected !== 2)
    row.assertions.push({ label, index: expected, ...v })
    await capture(page, row)
    return v
  }
  await state(0, 'initial source3slides boundaries andsamplepaused')
  await page.mouse.move(row.width * 0.6, row.height * 0.55)
  for (let n = 1; n <= 6; n++) {
    await page.mouse.wheel(0, 1)
    await page.waitForTimeout(40)
    expect(await index()).toBe(0)
  }
  row.assertions.push({
    label: 'actualnative6wheel events below ORIGINALthreshold7 do not advance',
    events: 6,
  })
  await page.mouse.wheel(0, 1)
  await expect.poll(index).toBe(1)
  const lockStart = await $('body').evaluate(() => performance.now())
  for (let n = 0; n < 7; n++) {
    await page.mouse.wheel(0, 1)
    await page.waitForTimeout(35)
  }
  const lockEnd = await $('body').evaluate(() => performance.now())
  expect(lockEnd - lockStart).toBeLessThan(1600)
  expect(await index()).toBe(1)
  row.assertions.push({
    label:
      '7more physicalwheel events during ORIGINAL2000ms animation lock ignored before screenshotwork',
    actualEventBurstMs: lockEnd - lockStart,
  })
  await page.waitForTimeout(150)
  const middle = await state(
    1,
    'native seventh wheel triggers original2000ms effect, intermediate scale0point7',
    false,
  )
  expect(middle.bg.scale).toBeLessThan(0.86)
  expect(middle.bg.scale).toBeGreaterThan(0.68)
  await state(1, 'original transition settles slide2')
  await next.click()
  await expect.poll(index).toBe(2)
  await page.keyboard.press('ArrowUp')
  expect(await index()).toBe(2)
  await state(2, 'native nextclick lastslide andlockedArrowUp')
  await page.keyboard.press('ArrowDown')
  expect(await index()).toBe(2)
  const sample1 = await canvas.evaluate((e) => ({
    frames: e.codeSampleScene.frames,
    time: e.currentTime,
    png: e.toDataURL(),
  }))
  await page.waitForTimeout(450)
  const sample2 = await canvas.evaluate((e) => ({
    frames: e.codeSampleScene.frames,
    time: e.currentTime,
    png: e.toDataURL(),
  }))
  expect(sample2.frames).toBeGreaterThan(sample1.frames)
  expect(sample2.time).toBeGreaterThan(sample1.time)
  expect(hash(sample2.png)).not.toBe(hash(sample1.png))
  row.codeSampleEvidence = {
    actualFrames: [sample1.frames, sample2.frames],
    actualTimes: [sample1.time, sample2.time],
    pngSha256: [hash(sample1.png), hash(sample2.png)],
    originalMediaRecovered: false,
    audioPresent: false,
  }
  await prev.press('Enter')
  await state(1, 'native prevEnter pauses hidden ownscene')
  const paused = await canvas.evaluate((e) => ({
    frames: e.codeSampleScene.frames,
    time: e.currentTime,
  }))
  await page.waitForTimeout(300)
  expect(
    await canvas.evaluate((e) => ({ frames: e.codeSampleScene.frames, time: e.currentTime })),
  ).toEqual(paused)
  await page.keyboard.press('ArrowUp')
  await state(0, 'native originalArrowUp firstslide')
  await page.keyboard.press('ArrowLeft')
  expect(await index()).toBe(0)
  const cta = slides.nth(0).locator('.velo-slide__btn')
  await cta.hover()
  await expect(slides.nth(0)).toHaveClass(/is-hovering/)
  await page.waitForTimeout(600)
  const zoom = await slides
    .nth(0)
    .locator('.velo-slide__figure')
    .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)
  expect(Math.abs(zoom - 1.1)).toBeLessThan(0.001)
  await page.mouse.move(row.width - 15, 20)
  await expect(slides.nth(0)).not.toHaveClass(/is-hovering/)
  await page.setViewportSize({ width: row.width + 70, height: row.height })
  await state(0, 'native resize sourceviewport')
  await page.setViewportSize({ width: row.width, height: row.height })
  await next.press(' ')
  await state(1, 'final native Space next originaltransition')
  row.check =
    'originalVelocity130UIeffects-scale0point7-and20-60-20percent2000ms-preserved-native6wheelbelow7seventhadvances-andanimatinglock-sevenfurtherwheelignored-3slides-firstlastboundaries-nativeclick-Enter-Space-Arrows-originalCTAhover1point1-nativeResize-repeat-officialsamejquery311Velocity130UIpack510-exactomittedunverifiedfont-sourceSHA-noTTF-artifact-ownarrows-systemfonts-own2SVGs-missingMP4-ownCanvasactualtimedpixels-visibleplay-hiddenpause-nooriginalmedia-audio-claim'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V134' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V134:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
