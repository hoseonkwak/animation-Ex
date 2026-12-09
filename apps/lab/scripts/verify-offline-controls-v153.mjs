/* global console, document, innerWidth, getComputedStyle, settings, particleProps, particlePropCount, mouse, canvas, screen, stats, isMobile, ColorPalettes */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5503)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V153_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v153-preview'),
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
report.finalJavaScriptSyntaxContracts = []
for (const p of plans) {
  const i = catalog[p.slug],
    html = await readFile(stage + '/runtime/' + p.slug + '/' + i.version + '/index.html', 'utf8')
  let count = 0
  for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    if (m[1].trim()) {
      parse(m[1], { sourceType: 'unambiguous' })
      count++
    }
  }
  report.finalJavaScriptSyntaxContracts.push({ slug: p.slug, inlineScripts: count, passed: true })
}
report.legacyPluginExclusion = []
for (const p of plans)
  for (const f of p.offlineControlsRepairV65.replacedLegacyFiles) {
    expect(catalog[p.slug].files.includes(f.path)).toBe(false)
    expect(catalog[p.slug].hashes.some((x) => x.sha256 === f.sha256)).toBe(false)
    report.legacyPluginExclusion.push({
      slug: p.slug,
      path: f.path,
      sha256: f.sha256,
      wholeFileExcluded: true,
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
    field = $('body>canvas')
  row.assertions = []
  await expect(field).toHaveCount(1)
  async function state(label) {
    const st = await field.evaluate(() => ({
      settings: Object.fromEntries(Object.entries(settings).filter(([key]) => key !== '_gsap')),
      phone: isMobile.phone,
      mouse: [...mouse],
      width: canvas.width,
      height: canvas.height,
      screenWidth: screen.width,
      screenHeight: screen.height,
      propsLength: particleProps.length,
      propCount: particlePropCount,
      statsConnected: stats.dom.isConnected,
      particles: Array.from({ length: 8 }, (_, n) =>
        Array.from(particleProps.slice(n * 6, n * 6 + 6)),
      ),
      palettes: ColorPalettes.length,
    }))
    expect(st.propsLength).toBe(st.settings.particleCount * 6)
    expect(st.propCount).toBe(6)
    expect(st.palettes).toBe(6)
    for (const p of st.particles) {
      const [x, y, r, color, x2, y2] = p
      expect(color).toBeGreaterThanOrEqual(0)
      expect(color).toBeLessThanOrEqual(4)
      const angle = Math.atan2(st.mouse[1] - y, st.mouse[0] - x),
        distance = Math.hypot(x - st.mouse[0], y - st.mouse[1]),
        mapped =
          st.settings.lineGrowth +
          ((0 - st.settings.lineGrowth) * (distance - st.settings.minDistance)) /
            (st.settings.maxDistance + st.settings.distanceGrowth - st.settings.minDistance),
        len = st.settings.lineLength + mapped,
        direction = st.settings.lookAtMouse ? 1 : -1
      expect(Math.abs(r - angle)).toBeLessThan(0.000001)
      expect(Math.abs(x2 - (x + len * Math.cos(angle) * direction))).toBeLessThan(0.001)
      expect(Math.abs(y2 - (y + len * Math.sin(angle) * direction))).toBeLessThan(0.001)
    }
    row.assertions.push({ label, state: st })
    return st
  }
  await page.waitForTimeout(400)
  const initial = await state('originalRandom3000or2000AndExactLineMath')
  expect(initial.phone).toBe(row.width < 700)
  expect(initial.settings.particleCount).toBe(row.width < 700 ? 2000 : 3000)
  expect(initial.settings.lineGrowth).toBe(row.width < 700 ? 25 : 50)
  expect(initial.settings.lineLength).toBe(row.width < 700 ? 5 : 10)
  const iframe = await page.locator('iframe').boundingBox()
  let touch
  const x = 80,
    y = 400
  if (row.width < 700) {
    touch = await page.context().newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: iframe.x + x, y: iframe.y + y }],
    })
    row.pointerDevice = 'real-CDP-touch'
  } else {
    await page.mouse.move(iframe.x + x, iframe.y + y)
    await page.mouse.down()
  }
  await page.waitForTimeout(1500)
  const held = await state('nativePointerHeldGrowthSameElasticTweenAndEndpointMath')
  expect(held.mouse[0]).toBeCloseTo(x, 0)
  expect(held.mouse[1]).toBeCloseTo(y, 0)
  expect(held.settings.distanceGrowth).toBeCloseTo(initial.settings.mouseDownGrowth, 1)
  row.heldCanvasSha256 = hash(await field.screenshot())
  if (touch) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await touch.detach()
  } else await page.mouse.up()
  await page.waitForTimeout(1500)
  expect((await state('nativeReleaseReturnsZero')).settings.distanceGrowth).toBeCloseTo(0, 1)
  await field.focus()
  await page.keyboard.down('Space')
  await page.waitForTimeout(1500)
  expect((await state('nativeSpaceHoldsSameGrowth')).settings.distanceGrowth).toBeCloseTo(
    initial.settings.mouseDownGrowth,
    1,
  )
  await page.keyboard.up('Space')
  await page.waitForTimeout(1500)
  expect((await state('nativeSpaceReleaseSameZero')).settings.distanceGrowth).toBeCloseTo(0, 1)
  await $('.close-button').click()
  async function controller(name) {
    return $('.cr').filter({
      has: scope.locator('.property-name', { hasText: new RegExp('^' + name + '$') }),
    })
  }
  const look = await controller('lookAtMouse')
  await look.locator('input').check()
  await page.waitForTimeout(150)
  expect((await state('originalGuiReverseRayDirection')).settings.lookAtMouse).toBe(true)
  const glow = await controller('glow')
  await glow.locator('input').uncheck()
  await page.waitForTimeout(150)
  expect((await state('originalGuiGlowOff')).settings.glow).toBe(false)
  const motion = await controller('motionBlur')
  await motion.locator('input').check()
  expect((await state('originalGuiMotionBlur')).settings.motionBlur).toBe(true)
  await motion.locator('input').uncheck()
  const palette = await controller('ColorPaletteId')
  await palette.locator('input').fill('4')
  await palette.locator('input').press('Enter')
  await palette.locator('input').press('Tab')
  await page.waitForTimeout(150)
  expect((await state('originalGuiPalette4')).settings.ColorPaletteId).toBe(4)
  const count = await controller('particleCount')
  await count.locator('input').fill('1500')
  await count.locator('input').press('Enter')
  await count.locator('input').press('Tab')
  await page.waitForTimeout(150)
  expect((await state('originalGuiParticleBufferReallocated1500')).propsLength).toBe(9000)
  const stat = await controller('stats')
  await stat.locator('input').check()
  expect((await state('originalGuiRealStatsPanel')).statsConnected).toBe(true)
  await stat.locator('input').uncheck()
  expect((await state('originalGuiStatsRemoved')).statsConnected).toBe(false)
  await $('.close-button').click()
  await page.setViewportSize({ width: 320, height: 650 })
  await page.waitForTimeout(300)
  const resized = await state('originalResizeCanvasBufferReinit')
  expect(resized.width).toBe(320)
  expect(resized.height).toBe(650)
  expect(resized.screenWidth).toBe(320)
  expect(resized.screenHeight).toBe(650)
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(300)
  await state('restoredViewportOriginalRender')
  await capture(page, row)
  row.check =
    'raw-final-hashes-and-AST; sameofficial-datgui073-ismobile041CC0-compatibleStats017-GSAP315; original3000PC2000phone-sixFloatProps-noRNG-clockoverride; actualPointerTouch-and-Space-growth-hold-release; CPUatan2-distance-normalize-interpolate-vector-first8particles-every-state; native-originalGUI-palette-lookAtMouse-glow-motionblur-particlecount-realStats-toggle; actualCanvasPNG-change-resize-buffer-reinit; errors-blocked-overflow0; two-viewports-two-independent-runs'
}
async function verify(plan, run, viewport) {
  const item = catalog[plan.slug],
    page = await browser.newPage({
      viewport,
      hasTouch: viewport.width < 700,
      ...(viewport.width < 700
        ? {
            userAgent:
              'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
          }
        : {}),
    }),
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V153' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V153:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
