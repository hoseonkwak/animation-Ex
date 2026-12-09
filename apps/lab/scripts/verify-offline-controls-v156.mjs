/* global console, document, innerWidth, getComputedStyle, gsap */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5511)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V156_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v156-preview'),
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
    root = $('.slideshow')
  row.assertions = []
  const titles = [
    'LIGHT STUDY',
    'FLOW FIELD',
    'COLOR RHYTHM',
    'SHAPE NOTES',
    'MOVING LINES',
    'PAPER SCENES',
    'LAYER PLAY',
    'NEXT VIEW',
  ]
  await expect(scope.locator('body')).not.toHaveClass(/loading/)
  await expect($('.slide')).toHaveCount(8)
  await expect($('object')).toHaveCount(0)
  await expect($('iframe')).toHaveCount(0)
  async function snap() {
    return await root.evaluate((e) => ({
      s: e.ownSlideshowSnapshot,
      frozen:
        Object.isFrozen(e.ownSlideshowSnapshot) &&
        Object.isFrozen(e.ownSlideshowSnapshot.slides) &&
        Object.isFrozen(e.ownSlideshowSnapshot.slides[0].transforms[0]),
      actual: [...e.querySelectorAll('.slide')].map((el) => {
        const w = el.querySelector('.slide__img-wrap')
        return {
          x: Number(gsap.getProperty(w, 'x')),
          y: Number(gsap.getProperty(w, 'y')),
          rx: Number(gsap.getProperty(w, 'rotationX')),
          ry: Number(gsap.getProperty(w, 'rotationY')),
          rz: Number(gsap.getProperty(w, 'rotationZ')),
          scale: Number(gsap.getProperty(el.querySelector('.slide__img'), 'scaleX')),
          title: el.querySelector('.slide__title').textContent,
          tabIndex: w.tabIndex,
        }
      }),
    }))
  }
  async function ready() {
    await expect
      .poll(() => root.evaluate((e) => e.ownSlideshowSnapshot.animating), {
        timeout: 6000,
        intervals: [32, 50, 100],
      })
      .toBe(false)
    await page.waitForTimeout(60)
  }
  async function state(label, index, open = false) {
    const v = await snap(),
      st = v.s
    expect(v.frozen).toBe(true)
    expect(st.total).toBe(8)
    expect(st.current).toBe(index)
    expect(st.contentOpen).toBe(open)
    expect(st.allowTilt).toBe(!open)
    expect(st.animating).toBe(false)
    const w = st.winsize.width,
      h = st.winsize.height
    for (let i = 0; i < 8; i++) {
      const s = st.slides[i],
        actual = v.actual[i],
        expected = [
          { x: -(w / 2 + s.width), y: -(h / 2 + s.height), rotation: -30 },
          { x: -(w / 2 - s.width / 3), y: -(h / 2 - s.height / 3), rotation: 0 },
          { x: 0, y: 0, rotation: 0 },
          { x: w / 2 - s.width / 3, y: h / 2 - s.height / 3, rotation: 0 },
          { x: w / 2 + s.width, y: h / 2 + s.height, rotation: 30 },
          { x: -(w / 2 - s.width / 2 - w * 0.075), y: 0, rotation: 0 },
        ]
      expect(s.transforms).toEqual(expected)
      const pos = s.current
        ? open
          ? 5
          : 2
        : s.left
          ? open
            ? 0
            : 1
          : s.right
            ? open
              ? 4
              : 3
            : null
      if (pos !== null) {
        expect(actual.x).toBeCloseTo(expected[pos].x, 1)
        expect(actual.y).toBeCloseTo(expected[pos].y, 1)
        expect(actual.rx).toBeCloseTo(0, 2)
        expect(actual.ry).toBeCloseTo(0, 2)
        expect(actual.rz).toBeCloseTo(expected[pos].rotation, 2)
      }
      if (!open && s.current) expect(actual.title).toBe(titles[i])
    }
    row.assertions.push({ label, snapshot: v })
    return v
  }
  await ready()
  await state('initialOriginalFivePositionsOnEightOwnScenes', 0)
  async function navigate(key, index) {
    await root.focus()
    await page.keyboard.press(key)
    const before = await root.evaluate((e) => e.ownSlideshowSnapshot)
    expect(before.animating).toBe(true)
    expect(before.current).toBe(index)
    await page.keyboard.press(key)
    expect((await root.evaluate((e) => e.ownSlideshowSnapshot)).current).toBe(index)
    await ready()
    return await state('native' + key + 'OriginalPoint8MoveAndLetterCompletion', index)
  }
  for (let i = 0; i < 8; i++) {
    if (i) await navigate('ArrowRight', i)
    await root.focus()
    await page.keyboard.press('Enter')
    await ready()
    await state('nativeEnterOriginalDetailPositionsAndDeco' + i, i, true)
    await expect($('.content__item--current')).toContainText(titles[i])
    await expect($('.content__item--current .content__text')).toContainText('HTML, CSS')
    await expect($('.content__close')).toBeFocused()
    row.assertions.push({
      label: 'actualDetail' + i + 'OwnCodePixelCapture',
      captureSha256: hash(await page.locator('iframe').screenshot()),
    })
    await page.keyboard.press('Escape')
    await ready()
    await state('nativeEscapeOriginalCloseRestore' + i, i, false)
    await expect($('.content__item--current')).toHaveCount(0)
  }
  await navigate('ArrowRight', 0)
  await navigate('ArrowLeft', 7)
  await navigate('ArrowRight', 0)
  const image = $('.slide--current .slide__img-wrap'),
    box = await image.boundingBox()
  let touch
  if (row.width < 700) {
    touch = await page.context().newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width * 0.5, y: box.y + box.height * 0.5 }],
    })
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: box.x + box.width * 0.7, y: box.y + box.height * 0.35 }],
    })
    row.pointerDevice = 'real-CDP-touch'
  } else await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.35)
  await expect.poll(() => image.evaluate((e) => !!e.ownTiltInput)).toBe(true)
  await page.waitForTimeout(1700)
  const tilt = await image.evaluate((e) => ({
    input: e.ownTiltInput,
    actual: {
      x: Number(gsap.getProperty(e, 'x')),
      y: Number(gsap.getProperty(e, 'y')),
      rx: Number(gsap.getProperty(e, 'rotationX')),
      ry: Number(gsap.getProperty(e, 'rotationY')),
      scale: Number(gsap.getProperty(e.querySelector('.slide__img'), 'scaleX')),
    },
  }))
  const basis = tilt.input,
    tx = (40 * basis.relative.x) / basis.bounds.width - 20,
    ty = (40 * basis.relative.y) / basis.bounds.height - 20,
    rx = (30 * basis.relative.y) / basis.bounds.height - 15,
    ry = (30 * basis.relative.x) / basis.bounds.width - 15
  expect(basis.relative.x).toBeCloseTo(basis.client.x - basis.bounds.left, 3)
  expect(basis.relative.y).toBeCloseTo(basis.client.y - basis.bounds.top, 3)
  expect(basis.translation.x).toBeCloseTo(tx, 5)
  expect(basis.translation.y).toBeCloseTo(ty, 5)
  expect(basis.rotation.x).toBeCloseTo(rx, 5)
  expect(basis.rotation.y).toBeCloseTo(ry, 5)
  expect(tilt.actual.x).toBeCloseTo(tx, 2)
  expect(tilt.actual.y).toBeCloseTo(ty, 2)
  expect(tilt.actual.rx).toBeCloseTo(rx, 2)
  expect(tilt.actual.ry).toBeCloseTo(ry, 2)
  expect(tilt.actual.scale).toBeCloseTo(1.1, 3)
  row.assertions.push({
    label: 'actualNativePointerOriginal40px30degTiltAndPoint8Hover',
    tilt,
    independentCPU: { tx, ty, rx, ry },
    captureSha256: hash(await page.locator('iframe').screenshot()),
  })
  if (touch) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await touch.detach()
  } else await page.mouse.move(1, row.height - 1)
  await page.waitForTimeout(2000)
  await state('original1point8LeaveReset', 0)
  await page.setViewportSize({ width: 320, height: 650 })
  await page.waitForTimeout(200)
  const resized = await state('originalResponsiveRecalculation', 0)
  expect(resized.s.winsize).toEqual({ width: 320, height: 650 })
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(200)
  await state('restoredOriginalResponsiveGeometry', 0)
  await capture(page, row)
  row.check =
    'raw-final-hashes-AST; originalCodropsMIT-source+sameimagesLoaded414-GSAP315; own8SVGandHTML-no-film-photos-objects-APIs-restored; native8details-EnterEscape-close-and-contentpixels; nativeArrow8next-loop-prevwrap-guard; independentCPU-fivePositions-vs-original-transformarrays-and-actualDOMGSAP; originalletters-randomRNG-preserved; realmouse-or-CDPtouch-original40px30deg-1point5tilt+point8hover1point1+1point8reset; readOnlyfrozen-scalar-no-clockobjectmutation; actualresize; errors-blocked-overflow0; two-viewports-two-independent-runs'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V156' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V156:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
