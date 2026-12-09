/* global console, document, innerWidth, getComputedStyle, SCENE, THREE, WINDOW_SIZE, MOUSE_POSITION, TIME, RENDERER */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { PNG } from 'pngjs'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5493)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V144_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v144-preview'),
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
report.originalShaderContracts = []
for (const p of plans) {
  const i = catalog[p.slug],
    html = await readFile(stage + '/runtime/' + p.slug + '/' + i.version + '/index.html', 'utf8')
  let count = 0
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/x-shader/.test(m[1])) {
      const id = m[1].match(/id="([^"]+)"/)[1],
        contract = p.offlineControlsRepairV65.originalShaderContracts.find((x) => x.id === id)
      expect(hash(m[2])).toBe(contract.sha256)
      expect(Buffer.byteLength(m[2])).toBe(contract.bytes)
      report.originalShaderContracts.push({
        slug: p.slug,
        id,
        sha256: contract.sha256,
        originalBytesUnchanged: true,
      })
    } else if (m[2].trim()) {
      parse(m[2], { sourceType: 'unambiguous' })
      count++
    }
  }
  report.finalJavaScriptSyntaxContracts.push({
    slug: p.slug,
    inlineJavaScript: count,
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
  await expect($('.canvas-container canvas')).toHaveCount(1)
  await expect
    .poll(() =>
      $('.canvas-container').evaluate(
        () => SCENE.children.filter((e) => e instanceof THREE.Mesh).length,
      ),
    )
    .toBe(1)
  await page.waitForTimeout(200)
  async function state() {
    return await $('.canvas-container').evaluate(() => ({
      revision: THREE.REVISION,
      window: { x: WINDOW_SIZE.x, y: WINDOW_SIZE.y },
      mouse: { x: MOUSE_POSITION.x, y: MOUSE_POSITION.y },
      time: TIME,
      mesh: SCENE.children
        .filter((e) => e instanceof THREE.Mesh)
        .map((e) => ({
          imageSize: {
            x: e.material.uniforms.uImageSize.value.x,
            y: e.material.uniforms.uImageSize.value.y,
          },
          segments: {
            width: e.geometry.parameters.widthSegments,
            height: e.geometry.parameters.heightSegments,
          },
          images: [
            e.material.uniforms.uImage1.value.image,
            e.material.uniforms.uImage2.value.image,
          ].map((i) => ({ width: i.width, height: i.height, complete: i.complete })),
        })),
      canvas: { width: RENDERER.domElement.width, height: RENDERER.domElement.height },
      glError: RENDERER.getContext().getError(),
    }))
  }
  async function pixels(label) {
    await page.waitForTimeout(200)
    const s = await state()
    expect(s.revision).toBe('99')
    expect(s.glError).toBe(0)
    expect(s.mesh[0].segments).toEqual({ width: 100, height: 100 })
    expect(s.mesh[0].images.every((i) => i.complete && i.width === 1920 && i.height === 1080)).toBe(
      true,
    )
    const bytes = await $('.canvas-container canvas').screenshot(),
      png = PNG.sync.read(bytes),
      proof = [],
      aspect = 1920 / 1080,
      ratioX = Math.min(s.window.x / s.window.y / aspect, 1),
      ratioY = Math.min((s.window.y / s.window.x) * aspect, 1),
      mx = s.mouse.x / s.window.x,
      my = s.mouse.y / s.window.y
    for (const fx of [0.35, 0.5, 0.65])
      for (const fy of [0.42, 0.5, 0.58]) {
        const x = Math.floor(png.width * fx),
          y = Math.floor(png.height * fy),
          u = (x + 0.5) / png.width,
          v = 1 - (y + 0.5) / png.height,
          texV = v * ratioY + (1 - ratioY) * 0.5
        expect(texV).toBeGreaterThan(0.3)
        expect(texV).toBeLessThan(0.7)
        const one = (mx > u && my < v) || (mx < u && my > v),
          index = one ? 0 : 1,
          color = [
            [40, 100, 190],
            [200, 140, 50],
          ][index],
          gray = (aspect * Math.abs(mx - u)) / ratioY + Math.abs(my - v) / ratioX > 0.6,
          expected = gray ? Array(3).fill(Math.round(color.reduce((a, b) => a + b, 0) / 5)) : color,
          offset = (y * png.width + x) * 4,
          actual = [...png.data.subarray(offset, offset + 4)]
        for (let c = 0; c < 3; c++) expect(Math.abs(actual[c] - expected[c])).toBeLessThanOrEqual(2)
        expect(actual[3]).toBe(255)
        proof.push({ x, y, texture: index + 1, gray, expectedRGB: expected, actualRGBA: actual })
      }
    row.assertions.push({
      label,
      state: s,
      gpuPngSha256: hash(bytes),
      independentCPUShaderPixels: proof,
    })
    await capture(page, row)
    return s
  }
  async function move(x, y) {
    if (row.width < 500) {
      const c = await page.context().newCDPSession(page)
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: Math.max(1, x + 5), y: y + 5 }],
      })
      await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await c.detach()
    } else await page.mouse.move(x, y)
    await expect
      .poll(() =>
        $('.canvas-container').evaluate(() => ({ x: MOUSE_POSITION.x, y: MOUSE_POSITION.y })),
      )
      .toEqual({ x, y: row.height - y })
  }
  await move(Math.round(row.width * 0.25), Math.round(row.height * 0.3))
  const first = await pixels('nativePointerQuarter')
  await move(Math.round(row.width * 0.8), Math.round(row.height * 0.7))
  const second = await pixels('nativePointerOpposite')
  expect(second.time).toBeGreaterThan(first.time)
  expect(
    Math.abs((second.time - first.time) / 0.005 - Math.round((second.time - first.time) / 0.005)),
  ).toBeLessThan(0.00001)
  await move(0, Math.round(row.height * 0.5))
  await pixels('nativePointerZeroCoordinate')
  await $('.canvas-container').focus()
  await page.keyboard.press('ArrowRight')
  const key = await pixels('nativeArrow40 sameuniform')
  expect(key.mouse.x).toBe(40)
  await page.keyboard.press('ArrowUp')
  const up = await pixels('nativeArrowUp40 sameuniform')
  expect(up.mouse.y).toBe(key.mouse.y + 40)
  await page.setViewportSize({ width: row.width === 390 ? 420 : 1120, height: row.height - 70 })
  await page.waitForTimeout(300)
  const resized = await pixels('resize originalaspect shader')
  expect(resized.window).toEqual({ x: row.width === 390 ? 420 : 1120, y: row.height - 70 })
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(250)
  await pixels('independent repeated originalviewport')
  row.check =
    'raw-and-final-hashes; unchanged-original-vertex-and-fragment-GLSL-hashes; exactofficialThree099-postprocessing; actualGPU-PNG-vs-independentCPU-quadrants-coverUV-and-diamondRGBsumover5-ninepixels; actualmouse-or-CDPtouch-pointerincludingzero; originalTIME005increment-no-clockoverride; nativeArrows40sameuniform; resize-originalshaderaspect; own1920x1080textures-not-originalphotos; two-viewports-two-independent-runs; no-external-network'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V144' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V144:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
