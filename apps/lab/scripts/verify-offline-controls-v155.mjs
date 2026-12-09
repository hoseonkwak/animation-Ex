/* global console, document, innerWidth, getComputedStyle, requestAnimationFrame */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

import { mountOwnLiquidSliderV155 } from './reconstruction-controls-v155-runtime.mjs'
const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5509)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V155_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v155-preview'),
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
    host = $('#rgbKineticSlider')
  row.assertions = []
  await expect(host.locator('canvas')).toHaveCount(1)
  await expect.poll(() => host.evaluate((e) => e.ownLiquidSnapshot?.loaded)).toBe(4)
  const r = plans[0].offlineControlsRepairV65
  expect(hash(await readFile('apps/lab/' + r.authoredLiquidEngine.module))).toBe(
    r.authoredLiquidEngine.moduleSha256,
  )
  expect(hash(mountOwnLiquidSliderV155.toString())).toBe(
    r.authoredLiquidEngine.serializedFunctionSha256,
  )
  async function snapshot() {
    return await host.evaluate((e) => {
      const s = e.ownLiquidSnapshot,
        c = e.querySelector('canvas'),
        gl = c.getContext('webgl'),
        pixels = []
      for (const fx of [0.45, 0.5, 0.55])
        for (const fy of [0.45, 0.5, 0.55]) {
          const x = Math.floor(c.width * fx),
            y = Math.floor(c.height * fy),
            rgba = new Uint8Array(4)
          gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
          pixels.push({ x, y, rgba: [...rgba] })
        }
      return {
        state: s,
        pixels,
        glError: gl.getError(),
        caption: e.querySelector('h1').textContent,
        transform: e.querySelector('.own-liquid-caption').style.transform,
        shadow: e.querySelector('h1').style.textShadow,
        png: c.toDataURL(),
      }
    })
  }
  function assertGPU(proof, label) {
    const st = proof.state
    expect(st.renderer).toBe('independent-native-WebGL')
    expect(st.originalPluginRecovered).toBe(false)
    expect(st.pixiBundled).toBe(false)
    expect(st.adapterBundled).toBe(false)
    expect(st.loaded).toBe(4)
    expect(st.linked).toBe(true)
    expect(st.glError).toBe(0)
    expect(proof.glError).toBe(0)
    expect(st.duration).toBe(1)
    expect(st.cursorMomentum).toBe(0.14)
    expect(st.cursorScaleIntensity).toBe(0.65)
    expect(st.swipeDistance).toBe(row.width * 0.4)
    expect(Math.abs(st.uniformProgress - st.progress)).toBeLessThan(0.000001)
    expect(Math.abs(st.uniformPointer[0] - st.pointer.x)).toBeLessThan(0.000001)
    expect(Math.abs(st.uniformPointer[1] - (1 - st.pointer.y))).toBeLessThan(0.000001)
    const colors = r.authoredLiquidEngine.backgroundRGB,
      one = colors[st.current],
      two = colors[st.next],
      rgb = one.map((v, k) => v * (1 - st.progress) + two[k] * st.progress)
    for (const p of proof.pixels) {
      rgb.forEach((v, k) => expect(Math.abs(p.rgba[k] - v)).toBeLessThanOrEqual(3))
      expect(p.rgba[3]).toBe(255)
    }
    row.assertions.push({
      label,
      state: st,
      actualGPU: proof.pixels,
      independentCPUMixRGB: rgb,
      caption: proof.caption,
      transform: proof.transform,
      shadow: proof.shadow,
      gpuPngSha256: hash(proof.png),
    })
    return st
  }
  await page.waitForTimeout(150)
  const initial = assertGPU(await snapshot(), 'initialOwnNativeGPU4TexturesNoPixi')
  expect(initial.current).toBe(0)
  const box = await host.boundingBox()
  async function pointer(fx, fy) {
    const x = box.x + box.width * fx,
      y = box.y + box.height * fy
    if (row.width < 700) {
      const t = await page.context().newCDPSession(page)
      await t.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: x - 10, y }],
      })
      await t.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
      await t.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await t.detach()
      row.pointerDevice = 'real-CDP-touch'
    } else await page.mouse.move(x, y)
    const pair = await host.evaluate(
      (e) =>
        new Promise((resolve) =>
          requestAnimationFrame(() => {
            const before = e.ownLiquidSnapshot
            requestAnimationFrame(() => resolve({ before, after: e.ownLiquidSnapshot }))
          }),
        ),
    )
    const n = pair.after.draws - pair.before.draws
    expect(n).toBeGreaterThanOrEqual(1)
    for (const axis of ['x', 'y']) {
      const expected =
        pair.before.target[axis] +
        (pair.before.pointer[axis] - pair.before.target[axis]) * 0.86 ** n
      expect(pair.after.pointer[axis]).toBeCloseTo(expected, 8)
      expect(pair.after.target[axis]).toBeCloseTo(axis === 'x' ? fx : fy, 2)
    }
    row.assertions.push({
      label: 'nativePointerExactReadonlyPoint14PerRAFRecurrence',
      pair,
      frameCount: n,
    })
    assertGPU(await snapshot(), 'pointerActuallyDrivesUniformAndCaptionTilt')
  }
  await pointer(0.8, 0.24)
  await pointer(0.2, 0.26)
  async function transition(action, expected) {
    await action()
    await expect.poll(() => host.evaluate((e) => e.ownLiquidSnapshot.transition)).toBe(true)
    await host.focus()
    const guardBefore = await host.evaluate((e) => ({
      transition: e.ownLiquidSnapshot.transition,
      next: e.ownLiquidSnapshot.next,
      p: e.ownLiquidSnapshot.progress,
    }))
    expect(guardBefore.transition).toBe(true)
    await page.keyboard.press('ArrowRight')
    const guardAfter = await host.evaluate((e) => ({
      transition: e.ownLiquidSnapshot.transition,
      next: e.ownLiquidSnapshot.next,
      p: e.ownLiquidSnapshot.progress,
    }))
    expect(guardAfter.transition).toBe(true)
    expect(guardAfter.next).toBe(expected)
    row.assertions.push({
      label: 'nativeKeyboardGuardBeforeGPUReadbackAssertions',
      guardBefore,
      guardAfter,
    })
    let peak
    await expect
      .poll(
        async () => {
          peak = await snapshot()
          return peak.state.progress > 0.2 && peak.state.progress < 0.8
        },
        { timeout: 5000, intervals: [16, 32, 50] },
      )
      .toBe(true)
    assertGPU(peak, 'actualOwnLiquidTransitionGPU-vs-CPUmix')

    await expect
      .poll(() => host.evaluate((e) => e.ownLiquidSnapshot.transition), { timeout: 5000 })
      .toBe(false)
    const end = assertGPU(await snapshot(), 'settledActualRGBNextTextureAndCaption')
    expect(end.current).toBe(expected)
    expect(end.next).toBe(expected)
    expect(end.progress).toBe(0)
    await expect($('.own-liquid-caption h1')).toHaveText(r.authoredLiquidEngine.labels[expected][0])
    await expect(host).toHaveAttribute('aria-busy', 'false')
  }
  await transition(() => $('.main-nav.prev').click(), 3)
  await transition(() => $('.main-nav.next').click(), 0)
  await host.focus()
  await transition(() => page.keyboard.press('ArrowRight'), 1)
  await $('.main-nav.next').focus()
  await transition(() => page.keyboard.press('Space'), 2)
  await transition(async () => {
    if (row.width < 700) {
      const t = await page.context().newCDPSession(page)
      await t.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: box.x + box.width * 0.88, y: box.y + box.height * 0.42 }],
      })
      for (let n = 1; n <= 8; n++) {
        await t.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [
            { x: box.x + box.width * (0.88 - (0.76 * n) / 8), y: box.y + box.height * 0.42 },
          ],
        })
        await page.waitForTimeout(20)
      }
      await t.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await t.detach()
    } else {
      await page.mouse.move(box.x + box.width * 0.88, box.y + box.height * 0.42)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width * 0.12, box.y + box.height * 0.42, { steps: 12 })
      await page.mouse.up()
    }
  }, 3)
  await host.focus()
  await transition(() => page.keyboard.press('ArrowRight'), 0)
  await $('.ticket .search').focus()
  await page.keyboard.press('Enter')
  await expect($('.own-liquid-note')).toContainText('실제 예약 서비스가 아닌')
  await page.setViewportSize({ width: 320, height: 650 })
  await page.waitForTimeout(300)
  const resized = await host.evaluate((e) => ({
    s: e.ownLiquidSnapshot,
    b: e.getBoundingClientRect().toJSON(),
  }))
  expect(resized.s.width).toBe(Math.floor(resized.b.width))
  expect(resized.s.height).toBe(Math.floor(resized.b.height))
  expect(resized.s.swipeDistance).toBe(128)
  expect(resized.s.glError).toBe(0)
  row.assertions.push({ label: 'actualResizeCanvasAndViewportSwipeThreshold', resized })
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(300)
  assertGPU(await snapshot(), 'restoredViewportRealGPU')
  await capture(page, row)
  row.check =
    'raw-final-hashes-AST; independentnativeWebGLmodule-functionSHA; originalPixi-plugin-images-NOTrecovered-noadapter-noCSPchange; 4ownSVGtextures-andownsampletext; nativeprevnext-leftwrap-rightwrap-Arrow-Space-and-real8stepSwipe; actualGPUreadPixels-vs-independentCPUmix-middle-and-end; exactreadonlycursorpoint14recurrence-and-uniform-Yflip-captiontilt; originalconfigkeyvalues-as-owninterpretation-notoriginalalgorithmclaim; nativeUILayoutSampleNotice; actualresize-buffer-andviewportpoint4threshold; errors-blocked-overflow0; two-viewports-two-independent-runs'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V155' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V155:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
