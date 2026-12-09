/* global console, document, innerWidth, innerHeight, getComputedStyle, DOMMatrix, scrollY, React */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5487)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V141_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v141-preview'),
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
report.preservedLibraryContracts = []
for (const p of plans) {
  const r = p.offlineControlsRepairV65,
    base = JSON.parse(await readFile('apps/lab/.wrangler/internal-preview-catalog/catalog.json'))[
      p.slug
    ],
    lib = r.preservedOriginalLibrary,
    raw = await readFile(
      'apps/lab/.wrangler/internal-preview-catalog/runtime/' +
        p.slug +
        '/' +
        base.version +
        lib.path,
    ),
    i = catalog[p.slug],
    html = await readFile(stage + '/runtime/' + p.slug + '/' + i.version + '/index.html', 'utf8')
  expect(hash(raw)).toBe(lib.sha256)
  expect(html.includes('<script>' + raw.toString() + '</script>')).toBe(true)
  report.preservedLibraryContracts.push({
    slug: p.slug,
    originalLibrarySha256: lib.sha256,
    inlineBytesUnchanged: true,
    readOnlyFiberObservation: true,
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
  await expect($('.letter')).toHaveCount(8)
  await expect($('.form')).toHaveCount(18)
  await page.waitForTimeout(2300)
  async function state(label) {
    const s = await $('.word').evaluate((e) => ({
      react: React.version,
      y: scrollY,
      h: innerHeight,
      forms: [...e.querySelectorAll('.form')].map((el) => {
        const k = Object.keys(el).find((k) => k.startsWith('__reactInternalInstance$'))
        let fiber = el[k]
        while (fiber && !fiber.stateNode?.element) fiber = fiber.return
        const v = fiber.stateNode.element,
          m = new DOMMatrix(getComputedStyle(el.querySelector('.parallax-inner')).transform)
        return {
          props: { ...v.props },
          offsets: { ...v.offsets },
          attributes: { ...v.attributes },
          x: m.m41,
          y: m.m42,
        }
      }),
    }))
    expect(s.react).toBe('16.9.0')
    for (const f of s.forms) {
      const top = f.attributes.top - s.y,
        bottom = f.attributes.bottom - s.y,
        inView =
          (top >= 0 && top <= s.h) || (bottom >= 0 && bottom <= s.h) || (top <= 0 && bottom >= s.h)
      expect(inView).toBe(true)
      const p = (-top + s.h) / f.attributes.totalDist,
        lo = f.offsets.yMin.value,
        hi = f.offsets.yMax.value,
        expected = f.props.slowerScrollRate ? lo + (hi - lo) * p : hi + (lo - hi) * p
      expect(f.y).toBeCloseTo(expected, 3)
      expect(f.x).toBeCloseTo(0, 3)
      expect(Math.abs(lo)).toBe(Math.abs(hi))
      expect(f.offsets.yMin.unit).toBe('px')
    }
    row.assertions.push({ label, readonlyOriginalFiberScalarSnapshot: s })
    await capture(page, row)
    return s
  }
  const first = await state('original2secondAutoTweenCompleted')
  const bounds = await $('.word').boundingBox()
  expect(bounds.y).toBeGreaterThan(-10)
  expect(bounds.y + bounds.height).toBeLessThan(row.height + 10)
  await page.mouse.move(row.width * 0.5, row.height * 0.5)
  await page.mouse.wheel(0, 140)
  await page.waitForTimeout(300)
  const down = await state('nativeWheel140')
  expect(down.y).toBeGreaterThan(first.y)
  expect(down.forms.some((f, i) => Math.abs(f.y - first.forms[i].y) > 5)).toBe(true)
  await page.mouse.wheel(0, -280)
  await page.waitForTimeout(300)
  const up = await state('nativeWheelReverse280')
  expect(up.y).toBeLessThan(down.y)
  expect(up.forms.some((f, i) => Math.abs(f.y - down.forms[i].y) > 10)).toBe(true)
  expect(up.forms.map((f) => f.props)).toEqual(first.forms.map((f) => f.props))
  row.assertions.push({ originalRngOffsetsUnchangedAcrossInputs: true })
  await page.setViewportSize({ width: row.width === 390 ? 420 : 1120, height: row.height - 70 })
  await page.waitForTimeout(350)
  await page.mouse.wheel(0, 100)
  await page.waitForTimeout(300)
  await state('nativeResizeThenWheel')
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(350)
  await capture(page, row)
  row.check =
    'raw-and-final-hashes; original-cached-library-bytes-retained-and-inline-before-App; compatible-MITReact169-not-original1561-recovery; exactPropTypes15510-loadbefore-dependent-library; original8letters18SVGforms; readonly-fiber-scalar-props-offsets-attributes; nativewheel-forward-reverse-exact-original-percent-and-offsetmath-all18forms; original2second-autoTween; noRNG-or-clock-overrides; native-resize-sourcepositionupdates; inlineSVGgradientfragments; two-viewports-two-independent-runs; no-external-network'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V141' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V141:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
