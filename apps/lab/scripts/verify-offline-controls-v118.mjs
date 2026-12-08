/* global console, document, innerWidth, swiper, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5441)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V118_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v118-preview'),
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
report.localStylesheetContracts = []
for (const plan of plans) {
  const r = plan.offlineControlsRepairV65,
    item = catalog[plan.slug],
    html = await readFile(
      stage + '/runtime/' + plan.slug + '/' + item.version + '/index.html',
      'utf8',
    )
  for (const c of r.localStylesheetContracts) {
    const bytes = await readFile('apps/lab/' + c.path)
    expect(hash(bytes)).toBe(c.sha256)
    expect(c.originalVersionRecovered).toBe(false)
    const text = bytes.toString(),
      fontFaces = text.match(/@font-face\s*\{[^{}]*\}/gi) || [],
      contract = c.removedUnusedFontFace
    expect(fontFaces).toHaveLength(contract.expectedMatches)
    expect(hash(fontFaces[0])).toBe(contract.declarationSha256)
    expect(hash(text.replace(/@font-face\s*\{[^{}]*\}/gi, ''))).toBe(contract.outputSha256)
    expect(hash(text)).toBe(contract.inputSha256)
    expect(hash(await readFile('apps/lab/' + c.licensePath))).toBe(c.licenseSha256)
    expect(html).toContain(c.inlineMarkup)
    report.localStylesheetContracts.push({
      ...c,
      inlineMarkupSha256: hash(c.inlineMarkup),
      inlineMarkup: undefined,
      passed: true,
    })
  }
  const v = r.dependencyBindings[0]
  expect(hash(await readFile('apps/lab/' + v.provenancePath))).toBe(v.provenanceSha256)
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
  row.originalUnversionedRuntimeVersionRecovered = false
  row.actualCommerceVerified = false
  const expectedColors = [
    'rgb(231, 223, 207)',
    'rgb(233, 191, 139)',
    'rgb(182, 214, 200)',
    'rgb(232, 99, 87)',
  ]
  async function selected(index, label) {
    await expect.poll(() => $('body').evaluate(() => swiper.realIndex)).toBe(index)
    await expect($('body')).toHaveAttribute('data-sld', String(index))
    await expect($('.swiper-pagination-current')).toHaveText(String(index + 1))
    await expect($('.swiper-pagination-total')).toHaveText('4')
    await page.waitForTimeout(1200)
    const active = $('.swiper-slide-active')
    await expect(active.locator('.bottle-bg')).toHaveCSS('opacity', '1')
    await expect(active.locator('.bottle-img')).toHaveCSS('opacity', '1')
    await expect(active.locator('.main-title')).toHaveCSS('opacity', '1')
    await expect($('.container')).toHaveCSS('background-color', expectedColors[index])
    await expect($('.header')).toHaveCSS('background-color', expectedColors[index])
    const title = await active.locator('.main-title').evaluate((e) => ({
      text: e.textContent,
      scrollWidth: e.scrollWidth,
      clientWidth: e.clientWidth,
    }))
    expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth + 2)
    const alpha = await active.locator('.bottle-img').evaluate(async (e) => {
      const img = new document.defaultView.Image()
      img.src = e.src
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const c = canvas.getContext('2d')
      c.drawImage(img, 0, 0)
      return {
        corner: c.getImageData(0, 0, 1, 1).data[3],
        center: c.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3],
      }
    })
    expect(alpha).toEqual({ corner: 0, center: 255 })
    row.assertions.push({
      actualNativeInput: label,
      index,
      title,
      actualBodyAndHeaderColor: expectedColors[index],
      transparentOwnBottlePixels: alpha,
    })
    await capture(page, row)
  }
  await selected(0, 'source initial fourproduct hero state bound to initial bodytheme0')
  for (const index of [1, 2, 3, 0]) {
    await $('.swiper-next-button').click()
    await selected(index, 'original native next button loop')
  }
  await $('.swiper-prev-button').click()
  await selected(3, 'original native previous wraps')
  await $('.swiper-next-button').focus()
  await page.keyboard.press('Enter')
  await selected(0, 'original Swiper a11y next Enter')
  await page.keyboard.press(' ')
  await selected(1, 'original Swiper a11y next Space')
  const photo = await $('.swiper-slide-active .bottle-img').boundingBox(),
    x = photo.x + photo.width / 2,
    y = Math.max(100, Math.min(row.height - 100, photo.y + photo.height / 2))
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(Math.max(12, x - Math.min(220, row.width * 0.42)), y, { steps: 15 })
  await page.mouse.up()
  await selected(
    2,
    'original physical pointer swipe through product area, overlay only actual buttons captures events',
  )
  const reading = await $('.container').evaluate((e) => ({
    scrollHeight: e.scrollHeight,
    clientHeight: e.clientHeight,
    before: e.scrollTop,
  }))
  if (reading.scrollHeight > reading.clientHeight + 5) {
    await page.mouse.move(Math.floor(row.width / 2), row.height - 120)
    await page.mouse.wheel(0, -3000)
    await expect.poll(() => $('.container').evaluate((e) => e.scrollTop)).toBe(0)
    const nativeDownBefore = await $('.container').evaluate((e) => e.scrollTop)
    await page.mouse.wheel(0, 600)
    await expect
      .poll(() => $('.container').evaluate((e) => e.scrollTop))
      .toBeGreaterThan(nativeDownBefore)
    const after = await $('.container').evaluate((e) => e.scrollTop)
    row.assertions.push({
      actualNativeInput: 'native internal content reading wheel',
      reading,
      nativeDownBefore,
      after,
    })
    await page.mouse.wheel(0, -3000)
    await page.waitForTimeout(450)
  }
  await capture(page, row)
  row.check =
    'captured-fourproduct-hero-fade-navnext-loop-prev-native-a11yEnter-Space-actual-swipe-bodydata-sld-fraction1to4-header+container4colors-active-title+bg+bottle-opacity-transparent-own-bottle-alpha-and-title-no-horizontalclip-internalreading-scroll;official-pinned-compatibleSwiper847-originalunversioned-not-recovered-no-brandasset-commerce-equivalence'
}
async function verify(plan, run, viewport) {
  const item = catalog[plan.slug],
    page = await browser.newPage({ viewport }),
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
        g.documentWidth > viewport.width + 2 ||
        g.bodyWidth > viewport.width + 2 ||
        g.controls.some((b) => b.x < -2 || b.right > viewport.width + 2),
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
  await Promise.all([worker(), worker()])
  report.complete = true
  report.passed = report.items.filter((item) => item.passed).length
  await writeFile(
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V118' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V118:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
