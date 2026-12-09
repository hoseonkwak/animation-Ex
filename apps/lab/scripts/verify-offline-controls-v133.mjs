/* global console, document, innerWidth, getComputedStyle, gsap, Draggable, xPos, Image, DOMMatrix */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5471)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V133_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v133-preview'),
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
  await expect($('.img')).toHaveCount(10)
  await expect
    .poll(() =>
      $('.img').evaluateAll((es) => es.every((e) => +getComputedStyle(e).opacity > 0.999)),
    )
    .toBe(true)
  async function state(label) {
    const v = await $('#ring').evaluate((e) => ({
      rotation: +gsap.getProperty(e, 'rotationY'),
      xPos: xPos,
      drag: {
        x: +gsap.getProperty(document.getElementById('dragger'), 'x'),
        y: +gsap.getProperty(document.getElementById('dragger'), 'y'),
        active: Draggable.get(document.getElementById('dragger')).isDragging,
      },
      perspective: getComputedStyle(e.parentElement).perspective,
      cards: [...e.children].map((c, i) => ({
        i,
        rotationY: +gsap.getProperty(c, 'rotationY'),
        z: +gsap.getProperty(c, 'z'),
        y: +gsap.getProperty(c, 'y'),
        opacity: +getComputedStyle(c).opacity,
        bg: parseFloat(getComputedStyle(c).backgroundPositionX),
        origin: getComputedStyle(c).transformOrigin,
        zOrigin: c._gsap.zOrigin,
        matrixX: new DOMMatrix(getComputedStyle(c).transform).m41,
        matrixZ: new DOMMatrix(getComputedStyle(c).transform).m43,
        backface: getComputedStyle(c).backfaceVisibility,
      })),
    }))
    expect(v.perspective).toBe('2000px')
    for (const c of v.cards) {
      expect(Math.abs(((((c.rotationY + c.i * 36 + 180) % 360) + 360) % 360) - 180)).toBeLessThan(
        0.001,
      )
      expect(c.z).toBe(-500)
      expect(Math.abs(c.y)).toBeLessThan(0.001)
      expect(c.opacity).toBe(1)
      expect(c.zOrigin).toBe(500)
      const angle = (c.rotationY * Math.PI) / 180
      expect(Math.abs(c.matrixX + 500 * Math.sin(angle))).toBeLessThan(0.01)
      expect(Math.abs(c.matrixZ + 500 * Math.cos(angle))).toBeLessThan(0.01)
      expect(c.backface).toBe('hidden')
      const raw = v.rotation - 180 - c.i * 36,
        wrap = ((raw % 360) + 360) % 360
      expect(Math.abs(c.bg + (wrap / 360) * 400)).toBeLessThan(0.002)
    }
    row.assertions.push({ label, ...v })
    await capture(page, row)
    return v
  }
  const first = await state('original tenplanes intro complete actual depth andparallax')
  expect(first.rotation).toBe(180)
  let touch
  if (row.width < 700) touch = await page.context().newCDPSession(page)
  async function point(type, x, y) {
    if (touch)
      return touch.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y, radiusX: 2, radiusY: 2, force: 1 }],
      })
    if (type === 'touchStart') {
      await page.mouse.move(x, y)
      return page.mouse.down()
    }
    if (type === 'touchMove') return page.mouse.move(x, y)
    return page.mouse.up()
  }
  async function drag(target, label) {
    const startX = Math.floor(row.width / 2),
      y = Math.floor(row.height / 2)
    await point('touchStart', startX, y)
    await point('touchMove', startX + 12, y)
    await expect.poll(() => $('#dragger').evaluate((e) => Draggable.get(e).isDragging)).toBe(true)
    await page.waitForTimeout(700)
    const before = await state('native onDragStart source roundedcoordinate captured')
    await point('touchMove', target, y)
    await page.waitForTimeout(150)
    await point('touchEnd', target, y)
    await page.waitForTimeout(800)
    const after = await state(label)
    expect(after.drag.active).toBe(false)
    expect(after.drag.x).toBe(0)
    expect(after.drag.y).toBe(0)
    expect(after.xPos).toBe(Math.round(target))
    const expected = before.rotation - ((Math.round(target) - before.xPos) % 360)
    expect(Math.abs(after.rotation - expected)).toBeLessThan(0.02)
    expect(Math.abs(after.rotation - before.rotation)).toBeGreaterThan(5)
  }
  await drag(
    Math.floor(row.width / 2) + 100,
    'native ' + (touch ? 'CDPtouch' : 'mouse') + ' exactpositiveXdelta modulo360 ringrotation',
  )
  await drag(0, 'native clientXzero validtouchcoordinate negativeXdelta anddragreset')
  const box = $('.container')
  const beforeKey = await state('before nativekeyboard')
  await box.press('ArrowRight')
  await page.waitForTimeout(700)
  const right = await state('native ArrowRight original36degreepanel')
  expect(Math.abs(right.rotation - beforeKey.rotation + 36)).toBeLessThan(0.02)
  await box.press('ArrowLeft')
  await page.waitForTimeout(700)
  const left = await state('native ArrowLeft sameoriginaltween')
  expect(Math.abs(left.rotation - beforeKey.rotation)).toBeLessThan(0.02)
  await box.press('Home')
  await page.waitForTimeout(700)
  await state('native Home originalinitial180')
  await page.setViewportSize({ width: row.width + 70, height: row.height })
  await state('native widthresize same300px ring andoriginalperspective')
  await page.setViewportSize({ width: row.width, height: row.height })
  await drag(Math.floor(row.width / 2) - 85, 'final realopposite pointerrepeat')
  row.imageDimensions = await $('.img').evaluateAll(async (es) =>
    Promise.all(
      es.map(
        (e) =>
          new Promise((resolve, reject) => {
            const i = new Image()
            i.onload = () => resolve({ width: i.naturalWidth, height: i.naturalHeight })
            i.onerror = () => reject(Error('OWN_IMAGE_DECODE_FAILED'))
            i.src = getComputedStyle(e).backgroundImage.slice(5, -2)
          }),
      ),
    ),
  )
  for (const i of row.imageDimensions) expect(i).toEqual({ width: 700, height: 300 })
  row.check =
    'originalGSAPDraggable10plane36degree-spacing-zminus500-origin500-perspective2000-intro1point5stagger0point1-native' +
    (touch ? 'CDPtouch' : 'mouse') +
    '-positive-and-clientX0-coordinate-roundedXdelta-modulo360-relative-ringrotation-exact-defaulttween-preserved-resetdraglayerxy0-all10-backgroundParallax-independentwrapformula400px-own700x300texturedecode-nativeArrow36-Home180-resize-repeat-nontrialofficial315-local-unusedZeptoexcluded-no-originalsnap-orinertiaPluginclaim'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V133' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V133:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
