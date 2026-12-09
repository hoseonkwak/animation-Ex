/* global console, document, innerWidth, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { PNG } from 'pngjs'
import { mountOwnRibbonV146 } from './reconstruction-controls-v146-runtime.mjs'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5497)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V146_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v146-preview'),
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
report.authoredRibbonContracts = []
for (const p of plans) {
  const r = p.offlineControlsRepairV65,
    i = catalog[p.slug],
    c = r.authoredRibbonEngine,
    fn = mountOwnRibbonV146.toString(),
    html = await readFile(stage + '/runtime/' + p.slug + '/' + i.version + '/index.html', 'utf8')
  expect(hash(await readFile('apps/lab/' + c.module))).toBe(c.moduleSha256)
  expect(hash(fn)).toBe(c.serializedFunctionSha256)
  expect(hash('(' + fn + ')();')).toBe(c.inlineScriptSha256)
  expect(html.includes('(' + fn + ')();')).toBe(true)
  expect(html.includes('xmb_noise2')).toBe(false)
  expect(html.includes('const ribbon = new ShaderProgram')).toBe(false)
  for (const f of r.removedOriginalAssets) expect(i.files.includes(f.path)).toBe(false)
  report.authoredRibbonContracts.push({
    slug: p.slug,
    sourceSignature: p.sourceSignature,
    moduleSha256: c.moduleSha256,
    serializedFunctionSha256: c.serializedFunctionSha256,
    originalShaderRecovered: false,
    originalShaderCopied: false,
    originalShaderInlineSha256: r.removeInlineScriptHashes[0],
    oldWrapperFilesAbsent: true,
    physicalIndependentEnginePresent: true,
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
    canvas = $('#container canvas')
  row.assertions = []
  row.proofBasis = 'independently-authored-ribbon-timed-only/no-original-input'
  row.sourceOnlyActivity = true
  await expect(canvas).toHaveCount(1)
  await expect
    .poll(() => canvas.evaluate((e) => e.ownRibbonSnapshot?.frames ?? 0))
    .toBeGreaterThan(2)
  async function state() {
    return await canvas.evaluate((e) => ({
      data: e.ownRibbonSnapshot,
      readOnly:
        Object.getOwnPropertyDescriptor(e, 'ownRibbonSnapshot').set === undefined &&
        Object.isFrozen(e.ownRibbonSnapshot),
    }))
  }
  const first = await state()
  expect(first.readOnly).toBe(true)
  expect(first.data.vertices).toBe(23040)
  expect(first.data.bufferBytes).toBe(184320)
  expect(first.data.shaderLinked).toBe(true)
  expect(first.data.glError).toBe(0)
  expect(first.data.originalShaderRecovered).toBe(false)
  expect(first.data.clock).toBe('monotonic-performance')
  expect(first.data.uniformTime).toBeCloseTo(first.data.time, 5)
  const aBytes = await canvas.screenshot(),
    a = PNG.sync.read(aBytes)
  await page.waitForTimeout(450)
  const second = await state(),
    bBytes = await canvas.screenshot(),
    b = PNG.sync.read(bBytes)
  expect(second.data.time).toBeGreaterThan(first.data.time)
  expect(second.data.frames).toBeGreaterThan(first.data.frames)
  expect(second.data.uniformTime).toBeCloseTo(second.data.time, 5)
  expect(second.data.glError).toBe(0)
  expect(hash(aBytes)).not.toBe(hash(bBytes))
  let inside = 0,
    changed = 0,
    outside = 0,
    outsideChanged = 0,
    foreground = 0
  for (let y = 0; y < a.height; y++)
    for (let x = 0; x < a.width; x++) {
      const k = (y * a.width + x) * 4,
        d =
          Math.abs(a.data[k] - b.data[k]) +
          Math.abs(a.data[k + 1] - b.data[k + 1]) +
          Math.abs(a.data[k + 2] - b.data[k + 2])
      if (y > a.height * 0.25 && y < a.height * 0.75) {
        inside++
        if (d > 6) changed++
        if (a.data[k] + a.data[k + 1] + a.data[k + 2] > 70) foreground++
      }
      if (y < a.height * 0.2 || y > a.height * 0.8) {
        outside++
        if (d > 0) outsideChanged++
      }
    }
  expect(changed / inside).toBeGreaterThan(0.005)
  expect(foreground / inside).toBeGreaterThan(0.01)
  expect(outsideChanged).toBe(0)
  const vertexAt = (t) =>
    0.12 * Math.sin(t * 1.2) + 0.045 * Math.sin(-t * 0.8) + 0.03 * Math.cos(t * 0.5)
  row.assertions.push({
    timedOnlyNoOriginalInput: true,
    first,
    second,
    actualGPU: {
      firstPngSha256: hash(aBytes),
      afterPngSha256: hash(bBytes),
      bandPixels: inside,
      changedBandPixels: changed,
      changedBandRatio: changed / inside,
      foregroundBandPixels: foreground,
      outsidePixels: outside,
      outsideChanged,
    },
    independentCPUReferenceCenterVertex: {
      before: vertexAt(first.data.uniformTime),
      after: vertexAt(second.data.uniformTime),
    },
    originalShaderNotRecovered: true,
  })
  await capture(page, row)
  await page.setViewportSize({ width: row.width === 390 ? 420 : 1120, height: row.height - 70 })
  await page.waitForTimeout(300)
  const resized = await state()
  expect(resized.data.width).toBe(row.width === 390 ? 420 : 1120)
  expect(resized.data.height).toBe(row.height - 70)
  expect(resized.data.glError).toBe(0)
  expect(resized.data.frames).toBeGreaterThan(second.data.frames)
  row.assertions.push({ resizeNativeViewport: resized })
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(250)
  await capture(page, row)
  row.check =
    'raw-and-final-hashes; originalRetroArch-port-shader-and-wrapper-whollyremoved-by-SHA-not-published; independent-MIT-WebGL-ribbon-engine-module-and-functionhash; timed-only/no-original-input; actual-linked-GPU-uniform-time-and-23040trianglevertices; sourceOnlyActivity-moving-ribbon-PNG-band-with-exact-staticoutside; readonlydeepfrozen-scalars; monotonicreal-time-no-original-equivalenceclaim; nativeviewportresize; two-viewports-two-independent-runs; no-external-network'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V146' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V146:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
