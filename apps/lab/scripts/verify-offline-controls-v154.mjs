/* global console, document, innerWidth, getComputedStyle, slider, THREE, gsap, TextEncoder */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5505)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V154_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v154-preview'),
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
  const $ = (s) => scope.locator(s)
  row.assertions = []
  await expect($('.js-slider canvas')).toHaveCount(1)
  await expect
    .poll(() =>
      $('.js-slider').evaluate(
        () => slider.textures.every((t) => t.image?.complete) && slider.disp.image?.complete,
      ),
    )
    .toBe(true)
  const expectedShaders = plans[0].offlineControlsRepairV65.shaderContracts
  for (const c of expectedShaders) {
    const text = await $('.js-slider').evaluate((e, key) => slider[key], c.type)
    expect(hash(text)).toBe(c.sha256)
    expect(new TextEncoder().encode(text).length).toBe(c.bytes)
  }
  async function state() {
    return await $('.js-slider').evaluate(() => {
      const gl = slider.renderer.getContext(),
        w = slider.renderer.domElement.width,
        h = slider.renderer.domElement.height,
        pixels = []
      for (const fx of [0.3, 0.5, 0.7])
        for (const fy of [0.45, 0.5, 0.55]) {
          const x = Math.floor(w * fx),
            y = Math.floor(h * fy),
            rgba = new Uint8Array(4)
          gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
          pixels.push({ x, y, u: (x + 0.5) / w, v: (y + 0.5) / h, rgba: Array.from(rgba) })
        }
      return {
        revision: THREE.REVISION,
        current: slider.data.current,
        next: slider.data.next,
        total: slider.data.total,
        animating: slider.state.animating,
        initial: slider.state.initial,
        p: slider.mat.uniforms.dispPower.value,
        intensity: slider.mat.uniforms.intensity.value,
        texture1: slider.textures.indexOf(slider.mat.uniforms.texture1.value),
        texture2: slider.textures.indexOf(slider.mat.uniforms.texture2.value),
        images: slider.textures.map((t) => ({
          width: t.image.width,
          height: t.image.height,
          complete: t.image.complete,
        })),
        camera: {
          left: slider.camera.left,
          right: slider.camera.right,
          top: slider.camera.top,
          bottom: slider.camera.bottom,
        },
        geometry: {
          width: slider.scene.children[0].geometry.parameters.width,
          height: slider.scene.children[0].geometry.parameters.height,
        },
        canvas: { width: w, height: h },
        res: { x: slider.mat.uniforms.res.value.x, y: slider.mat.uniforms.res.value.y },
        glError: gl.getError(),
        drawCalls: slider.renderer.info.render.calls,
        preserve: gl.getContextAttributes().preserveDrawingBuffer,
        pixels,
        bullets: slider.bullets.map((b) => ({
          opacity: Number(getComputedStyle(b.querySelector('.js-slider-bullet__text')).opacity),
          scale: Number(gsap.getProperty(b.querySelector('.js-slider-bullet__line'), 'scaleX')),
        })),
      }
    })
  }
  function assertGpu(st, label) {
    expect(st.revision).toBe('99')
    expect(st.total).toBe(2)
    expect(st.intensity).toBe(0.5)
    expect(st.glError).toBe(0)
    expect(st.drawCalls).toBeGreaterThan(0)
    expect(st.preserve).toBe(true)
    expect(st.images.every((i) => i.complete && i.width === 1024 && i.height === 1024)).toBe(true)
    const colors = plans[0].offlineControlsRepairV65.gpuFixture.backgroundRGB,
      one = colors[st.texture1],
      two = colors[st.texture2],
      expected = one.map((v, k) => v * (1 - st.p) + two[k] * st.p)
    for (const px of st.pixels) {
      expect(px.v + 0.4 * 0.5 * st.p).toBeLessThan(0.9)
      expect(px.v - 0.4 * 0.5 * (1 - st.p)).toBeGreaterThan(0.12)
      for (let c = 0; c < 3; c++) expect(Math.abs(px.rgba[c] - expected[c])).toBeLessThanOrEqual(3)
      expect(px.rgba[3]).toBe(255)
    }
    row.assertions.push({ label, state: st, independentCPUTextureMixRGB: expected })
  }
  await page.waitForTimeout(300)
  const start = await state()
  assertGpu(start, 'initialOriginalThreeShaderExactRGB')
  expect(start.current).toBe(0)
  expect(start.p).toBe(0)
  row.initialGpuCaptureSha256 = hash(await $('.js-slider canvas').screenshot())
  async function next(kind, expectedCurrent) {
    if (kind === 'wheel') {
      await page.mouse.move(60, 300)
      await page.mouse.wheel(0, 300)
    } else if (kind === 'touch') {
      const box = await page.locator('iframe').boundingBox(),
        touch = await page.context().newCDPSession(page)
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: box.x + 90, y: box.y + 450 }],
      })
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: box.x + 90, y: box.y + 330 }],
      })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await touch.detach()
      row.pointerDevice = 'real-CDP-touch'
    } else {
      await $('.js-slider').focus()
      await page.keyboard.press(kind)
    }
    await expect
      .poll(async () => {
        const v = await state()
        return v.current === expectedCurrent && v.animating
      })
      .toBe(true)
    let middle
    await expect
      .poll(
        async () => {
          middle = await state()
          return middle.p > 0.2 && middle.p < 0.8
        },
        { timeout: 6000, intervals: [16, 32, 50] },
      )
      .toBe(true)
    assertGpu(middle, kind + 'ActualGPUOriginalExpoTransition')
    row.middleGpuCaptureSha256 = hash(await $('.js-slider canvas').screenshot())
    await scope.locator('.js-slider').focus()
    await page.keyboard.press('ArrowRight')
    expect((await state()).current).toBe(expectedCurrent)
    await expect.poll(async () => !(await state()).animating, { timeout: 8000 }).toBe(true)
    await page.waitForTimeout(100)
    const end = await state()
    expect(end.current).toBe(expectedCurrent)
    expect(end.texture1).toBe(expectedCurrent)
    expect(end.texture2).toBe((expectedCurrent + 1) % 3)
    expect(end.p).toBe(0)
    expect(end.initial).toBe(false)
    expect(end.bullets[expectedCurrent].opacity).toBeCloseTo(1, 3)
    expect(end.bullets[expectedCurrent].scale).toBeCloseTo(1, 3)
    assertGpu(end, kind + 'SettledAfterBothOriginalTimelinesFinalRender')
  }
  await next(row.width < 700 ? 'touch' : 'wheel', 1)
  await next('ArrowRight', 2)
  await next('Space', 0)
  await $('.js-nav a').filter({ hasText: 'Womens' }).click()
  await expect($('.js-nav a.is-active')).toHaveText('Womens')
  await expect($('.js-nav a.is-active')).toHaveAttribute('aria-current', 'page')
  await $('.sample-info').click()
  await expect($('.local-sample-note')).toContainText('샘플')
  await page.setViewportSize({ width: 320, height: 650 })
  await page.waitForTimeout(300)
  const resized = await state()
  expect(resized.canvas).toEqual({ width: 320, height: 650 })
  expect(resized.camera).toEqual({ left: -160, right: 160, top: 325, bottom: -325 })
  expect(resized.geometry).toEqual({ width: 320, height: 650 })
  expect(resized.res).toEqual({ x: 320, y: 650 })
  assertGpu(resized, 'actualResizeGPUCameraMeshBufferNoOriginalClockOverride')
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(300)
  await capture(page, row)
  row.check =
    'raw-final-hashes-and-AST; exact-original-vertex-fragment-hashes; sameofficialThree099MIT-GSAP315; nooriginalbrandphotos-ownSVG6portraits3background1displacement; native-wheel-or-CDPtouch-ArrowRight-Space-three-slide-loop; original2point5ExpoShader-and3point5TextImageTimeline-fullguard; readOnlyGPUreadPixels-vs-independent-CPU-mix-of-knownRGB-midtransition-and-final; actual-finalRender-missingcall-repair; native-category-link-localnotice; actualResizeOrthographicMeshBufferUniforms; errors-blocked-overflow0; two-viewports-two-independent-runs'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V154' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V154:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
