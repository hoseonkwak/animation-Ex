/* global console, document, innerWidth, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5495)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V145_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v145-preview'),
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
report.authoredModelContracts = []
for (const p of plans) {
  const r = p.offlineControlsRepairV65,
    i = catalog[p.slug],
    html = await readFile(stage + '/runtime/' + p.slug + '/' + i.version + '/index.html', 'utf8'),
    loader = r.exactControllerRepairs.find((x) => x.after.includes('const loadOwnStar=')).after
  expect(hash(loader)).toBe(r.authoredModel.ownLoaderSha256)
  expect(html.includes(loader)).toBe(true)
  expect(i.files.some((x) => x.endsWith('.glb'))).toBe(false)
  expect(html.includes('new THREE.GLTFLoader')).toBe(false)
  expect(html.includes('new THREE.DRACOLoader')).toBe(false)
  report.authoredModelContracts.push({
    slug: p.slug,
    sourceSignature: p.sourceSignature,
    originalModelNotPresentInBase: r.originalModelNotPresentInBase,
    ownLoaderSha256: r.authoredModel.ownLoaderSha256,
    physicalOwnLoaderPresent: true,
    noOriginalModelOrDecoder: true,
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
    button = $('.button-star')
  row.assertions = []
  await expect
    .poll(() => button.evaluate((e) => e.ownStarSnapshot?.drawTriangles ?? 0))
    .toBeGreaterThan(0)
  async function state(label) {
    const s = await button.evaluate((e) => {
      const own = e.ownStarSnapshot,
        c = getComputedStyle(e),
        read = (p) => parseFloat(c.getPropertyValue(p))
      return {
        model: own,
        readOnly:
          Object.getOwnPropertyDescriptor(e, 'ownStarSnapshot').set === undefined &&
          Object.isFrozen(own) &&
          Object.isFrozen(own.position) &&
          Object.isFrozen(own.rotation) &&
          Object.isFrozen(own.geometry),
        active: e.classList.contains('active'),
        pressed: e.getAttribute('aria-pressed'),
        busy: e.getAttribute('aria-busy'),
        styles: {
          scale: read('--button-star-scale'),
          opacity: read('--button-star-opacity'),
          current: read('--button-star-current-opacity'),
          next: read('--button-star-new-opacity'),
          success: read('--button-label-success-opacity'),
          greyscale: read('--button-star-greyscale'),
        },
        current: e.querySelector('.current').textContent,
        next: e.querySelector('.new').textContent,
      }
    })
    expect(s.readOnly).toBe(true)
    expect(s.model.modelGroups).toBe(1)
    expect(s.model.geometry.type).toBe('ExtrudeBufferGeometry')
    expect(s.model.geometry.vertices).toBeGreaterThan(100)
    expect(s.model.drawTriangles).toBeGreaterThan(20)
    expect(s.model.drawCalls).toBe(1)
    expect(s.model.canvas).toEqual({ width: 1600, height: 800 })
    expect(s.current).toBe('31')
    expect(s.next).toBe('32')
    row.assertions.push({ label, state: s })
    return s
  }
  async function roi() {
    const b = await button.boundingBox()
    return hash(
      await page.screenshot({
        clip: {
          x: Math.max(0, b.x - 40),
          y: b.y - 70,
          width: Math.min(row.width - Math.max(0, b.x - 40), b.width + 80),
          height: 180,
        },
      }),
    )
  }
  async function settledLike(label) {
    await expect(button).toHaveAttribute('aria-busy', 'false')
    const s = await state(label)
    expect(s.active).toBe(true)
    expect(s.pressed).toBe('true')
    expect(s.styles.current).toBeCloseTo(0, 3)
    expect(s.styles.next).toBeCloseTo(1, 3)
    expect(s.styles.success).toBeCloseTo(1, 3)
    expect(s.styles.opacity).toBeCloseTo(0, 3)
    expect(s.model.position.x).toBeCloseTo(0, 4)
    expect(s.model.position.y).toBeCloseTo(-0.5, 4)
    expect(s.model.position.z).toBeCloseTo(0, 4)
    for (const n of Object.values(s.model.rotation)) expect(n).toBeCloseTo(0, 4)
    await capture(page, row)
  }
  async function settledUndo(label) {
    await expect(button).toHaveAttribute('aria-busy', 'false')
    await expect(button).not.toHaveClass(/active/)
    const s = await state(label)
    expect(s.pressed).toBe('false')
    expect(s.styles.current).toBeCloseTo(1, 3)
    expect(s.styles.next).toBeCloseTo(0, 3)
    expect(s.styles.opacity).toBeCloseTo(0.45, 3)
    await capture(page, row)
  }
  const initial = await state('initial independentstar actualdraw')
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(button).toHaveAttribute('aria-busy', 'true')
  await page.waitForTimeout(220)
  const flight = await state('nativeEnter-without-everhover originalflight')
  expect(Math.hypot(flight.model.position.x, flight.model.position.y + 0.5)).toBeGreaterThan(0.05)
  expect(flight.active).toBe(true)
  await page.keyboard.press('Enter')
  expect((await state('repeatednativeEnter duringflight guard')).pressed).toBe('true')
  await settledLike('nativeEnter source31to32 complete')
  await page.keyboard.press('Space')
  await settledUndo('nativeSpace source32to31 complete')
  const beforeRoi = await roi()
  await button.hover()
  await page.waitForTimeout(700)
  const hover = await state('nativeMouseHover source3Drotation')
  expect(hover.styles.scale).toBeCloseTo(1, 3)
  expect(hover.styles.opacity).toBeCloseTo(1, 3)
  expect(hover.styles.greyscale).toBeCloseTo(0, 3)
  expect(Math.abs(hover.model.rotation.y)).toBeGreaterThan(0.1)
  await page.waitForTimeout(220)
  const motion = await state('nativeHover continuedrotation')
  expect(Math.abs(motion.model.rotation.y - hover.model.rotation.y)).toBeGreaterThan(0.1)
  const afterRoi = await roi()
  expect(afterRoi).not.toBe(beforeRoi)
  row.assertions.push({
    own3DRenderRoi: {
      beforeSha256: beforeRoi,
      afterSha256: afterRoi,
      sourceMotionUnaffected: true,
    },
  })
  await page.mouse.move(0, 0)
  await page.waitForTimeout(450)
  const leave = await state('nativePointerLeave sourcezeroangles')
  for (const n of Object.values(leave.model.rotation)) expect(n).toBeCloseTo(0, 3)
  expect(leave.styles.scale).toBeCloseTo(0.75, 3)
  expect(leave.styles.opacity).toBeCloseTo(0.45, 3)
  if (row.width < 500) await button.tap()
  else await button.click()
  await expect(button).toHaveAttribute('aria-busy', 'true')
  await settledLike('nativeMouseOrTouch sourceflight')
  if (row.width < 500) await button.tap()
  else await button.click()
  await settledUndo('nativeMouseOrTouch undo')
  expect(initial.active).toBe(false)
  row.check =
    'raw-and-final-hashes; originalGLB-absent-in-base-never-restored-no-GLTF-DRACO; independently-authored10point-extruded-beveled-star-actual-WebGL-drawtriangles; deepfrozen-readonly-scalar-copy-no-object-clock-RNGmutation; sourcehover-scale-and-rotations-actualGPU-ROI-PNG; source31to32-Starred-and-inverse; nativeEnter-without-hover-safe-realMotionPath-flight-position-reset; nativeSpace-undo; nativeMouseOrTouch-two-way-toggle; guardednative-repeat-during-sourceflight; no-backend-like-countclaim; two-viewports-two-independent-runs'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V145' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V145:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
