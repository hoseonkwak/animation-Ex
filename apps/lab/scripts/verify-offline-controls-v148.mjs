/* global console, document, innerWidth, getComputedStyle, gsap, window */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { PNG } from 'pngjs'
import { mountOwnNoiseButtonsV148 } from './reconstruction-controls-v148-runtime.mjs'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5501)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V148_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v148-preview'),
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
report.independentEngineContracts = []
for (const p of plans) {
  const r = p.offlineControlsRepairV65,
    c = r.authoredNoiseEngine,
    i = catalog[p.slug],
    fn = mountOwnNoiseButtonsV148.toString(),
    html = await readFile(stage + '/runtime/' + p.slug + '/' + i.version + '/index.html', 'utf8')
  expect(hash(await readFile('apps/lab/' + c.module))).toBe(c.moduleSha256)
  expect(hash(fn)).toBe(c.serializedFunctionSha256)
  expect(hash('(' + fn + ')();')).toBe(c.inlineScriptSha256)
  expect(html.includes('(' + fn + ')();')).toBe(true)
  expect(html.includes('class NoiseButton extends PIXI.Application')).toBe(false)
  expect(html.includes('unsafe-eval')).toBe(false)
  expect(i.files.some((x) => x.toLowerCase().includes('pixi'))).toBe(false)
  report.independentEngineContracts.push({
    slug: p.slug,
    sourceSignature: p.sourceSignature,
    moduleSha256: c.moduleSha256,
    serializedFunctionSha256: c.serializedFunctionSha256,
    physicalOwnEnginePresent: true,
    pixiOrRejectedAdapterBundled: false,
    originalRendererRecovered: false,
    originalBitmapMapsRecovered: false,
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

async function behavior(scope, page, row) {
  const $ = (s) => scope.locator(s)
  row.assertions = []
  await expect($('.noise_btn.canvas-ready')).toHaveCount(2)
  async function state(button) {
    return await button.evaluate((e) => ({
      data: e.ownNoiseSnapshot,
      readOnly:
        Object.getOwnPropertyDescriptor(e, 'ownNoiseSnapshot').set === undefined &&
        Object.isFrozen(e.ownNoiseSnapshot) &&
        Object.isFrozen(e.ownNoiseSnapshot.scale) &&
        Object.isFrozen(e.ownNoiseSnapshot.uniformScale),
    }))
  }
  async function pixels(button) {
    return await button.evaluate((e) => {
      const c = e.querySelector('canvas'),
        gl = c.getContext('webgl'),
        data = new Uint8Array(c.width * c.height * 4)
      gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, data)
      return { width: c.width, height: c.height, pixels: Array.from(data), error: gl.getError() }
    })
  }
  function png(value) {
    const out = new PNG({ width: value.width, height: value.height })
    const bytes = Buffer.from(value.pixels),
      stride = value.width * 4
    for (let y = 0; y < value.height; y++)
      bytes.copy(out.data, y * stride, (value.height - 1 - y) * stride, (value.height - y) * stride)
    return PNG.sync.write(out)
  }
  async function peak(button, action, label) {
    const waiting = button.evaluate(
      (e) =>
        new Promise((resolve, reject) => {
          const c = e.querySelector('canvas'),
            gl = c.getContext('webgl')
          let timer
          function captureOwnNoiseGPU() {
            const s = e.ownNoiseSnapshot
            if (s.running && s.scale.x > 15 && s.scale.y > 25) {
              gsap.ticker.remove(captureOwnNoiseGPU)
              window.clearTimeout(timer)
              const data = new Uint8Array(c.width * c.height * 4)
              gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, data)
              resolve({
                snapshot: s,
                width: c.width,
                height: c.height,
                pixels: Array.from(data),
                error: gl.getError(),
              })
            }
          }
          timer = window.setTimeout(() => {
            gsap.ticker.remove(captureOwnNoiseGPU)
            reject(new Error('NATIVE_NOISE_PEAK_NOT_OBSERVED'))
          }, 4000)
          gsap.ticker.add(captureOwnNoiseGPU)
        }),
    )
    await expect
      .poll(() =>
        button.evaluate(() =>
          gsap.ticker._listeners.some((fn) => fn.name === 'captureOwnNoiseGPU'),
        ),
      )
      .toBe(true)
    await action()
    const got = await waiting
    expect(got.error).toBe(0)
    const p = got.snapshot.progress,
      t = p * 0.5,
      ratio =
        t < 0.2 ? 1 - Math.pow(1 - t / 0.2, 2) : t <= 0.3 ? 1 : Math.pow(1 - (t - 0.3) / 0.2, 2)
    expect(got.snapshot.scale.x).toBeCloseTo(30 * ratio, 2)
    expect(got.snapshot.scale.y).toBeCloseTo(50 * ratio, 2)
    expect(got.snapshot.uniformScale.x).toBeCloseTo(got.snapshot.scale.x, 3)
    expect(got.snapshot.uniformScale.y).toBeCloseTo(got.snapshot.scale.y, 3)
    expect(got.snapshot.shift).toBeCloseTo(-got.width * 3 * 0.66 * Math.pow(1 - p, 2), 2)
    row.assertions.push({
      label,
      observedAfterRealNativeInput: true,
      readOnlyTickerObserverRemoved: true,
      snapshot: got.snapshot,
      independentOriginalTimelineMath: { time: t, scaleRatio: ratio },
      actualGpuPngSha256: hash(png(got)),
    })
    return got
  }
  for (let i = 0; i < 2; i++) {
    const button = $('.noise_btn').nth(i)
    await expect.poll(() => state(button).then((s) => s.data.running)).toBe(false)
    const initial = await state(button)
    expect(initial.readOnly).toBe(true)
    expect(initial.data.renderer).toBe('native-WebGL')
    expect(initial.data.originalRendererRecovered).toBe(false)
    expect(initial.data.duration).toBe(0.5)
    expect(initial.data.linked).toBe(true)
    expect(initial.data.glError).toBe(0)
    expect(initial.data.vertices).toBe(6)
    expect(initial.data.preserveDrawingBuffer).toBe(true)
    const before = await pixels(button)
    expect(before.error).toBe(0)
    const capture = await peak(
      button,
      async () => {
        if (row.width < 500) await button.tap()
        else await button.hover()
      },
      'nativeMouseHoverOrTouch button' + i,
    )
    let changed = 0
    for (let k = 0; k < before.pixels.length; k += 4) {
      const d = Math.abs(before.pixels[k + 3] - capture.pixels[k + 3])
      if (d > 5) changed++
    }
    expect(changed).toBeGreaterThan(20)
    await expect.poll(() => state(button).then((s) => s.data.running)).toBe(false)
    const after = await pixels(button)
    expect(after.error).toBe(0)
    expect(hash(png(after))).toBe(hash(png(before)))
    row.assertions.push({
      button: i,
      sourceShapeProfile: initial.data.profile,
      actualDisplacementChangedAlphaPixels: changed,
      baselineGpuPngSha256: hash(png(before)),
      peakGpuPngSha256: hash(png(capture)),
      restoredGpuPngSha256: hash(png(after)),
      restoredSamePixels: true,
    })
    await button.focus()
    await expect.poll(() => state(button).then((s) => s.data.running)).toBe(false)
    await peak(
      button,
      () => page.keyboard.press(i ? 'Space' : 'Enter'),
      'nativeKeyboard button' + i,
    )
    await expect.poll(() => state(button).then((s) => s.data.running)).toBe(false)
  }
  const handle = await $('.noise_btn canvas').first().elementHandle()
  await page.setViewportSize({ width: 320, height: row.height - 70 })
  await page.waitForTimeout(350)
  for (let i = 0; i < 2; i++) {
    const s = await state($('.noise_btn').nth(i))
    expect(s.data.width).toBe(260)
    expect(s.data.height).toBe(120)
    expect(s.data.linked).toBe(true)
    expect(s.data.glError).toBe(0)
    row.assertions.push({ nativeResize320: s })
  }
  expect(
    await $('.noise_btn canvas')
      .first()
      .evaluate((e, old) => e === old, handle),
  ).toBe(true)
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(350)
  const last = $('.noise_btn').first()
  await last.focus()
  await expect.poll(() => state(last).then((s) => s.data.running)).toBe(false)
  await page.keyboard.press('Space')
  row.afterCaptureSha256 = hash(await page.locator('iframe').screenshot())
  row.geometryCheckpoints = [await geometry(page, row)]
  row.check =
    'raw-and-final-hashes; originalPixi-inline-SHAremoved-and-no-Pixi-or-adapter-bundled; independent-nativeWebGL-module-functionhash-fixeduniforms; nativeMouseHover-or-touch-and-EnterSpace; actualGPU-RGBA-alpha-displacement-vs-baseline-and-exact-idle-restore; originalpoint2-point5-point2-overlap-timeline-scalarMath; no-render-or-clock-methods-forced-by-test; strictCSPunchanged-no-dynamicFunction; native320resize-samecanvas-program-linked; readonlydeepfrozen-GPUuniformsnapshot; originalrenderer-images-not-recovered; two-viewports-two-independent-runs'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V148' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V148:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
