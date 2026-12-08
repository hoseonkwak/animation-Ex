/* global console, document, innerWidth, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5465)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V130_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v130-preview'),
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
  const $ = (s) => scope.locator(s),
    products = $('#grid>.product')
  row.assertions = []
  await expect(products).toHaveCount(8)
  async function snap(label) {
    await page.waitForTimeout(120)
    row.assertions.push({
      label,
      cart: await $('#cart .cart-item span').allTextContents(),
      large: await $('.product.large').count(),
      empty: await $('#cart .empty').isVisible(),
    })
    await capture(page, row)
  }
  const category = $('.categories a').first(),
    size = $('.sizes a').first()
  await category.click()
  await expect(category).toHaveClass(/checked/)
  await category.press('Enter')
  await expect(category).not.toHaveClass(/checked/)
  await size.click()
  await expect(size).toHaveClass(/checked/)
  row.filterBehavior = 'originalcheckboxUIonly-no-actualproductfilterclaim'
  for (let i = 0; i < 8; i++) {
    const p = products.nth(i),
      make = p.locator('.make3D')
    await p.scrollIntoViewIfNeeded()
    await p.locator('.view_gallery').press(i % 2 ? 'Enter' : ' ')
    await expect(make).toHaveClass(/flip180/)
    await page.waitForTimeout(650)
    const carousel = p.locator('.carousel-container'),
      count = await carousel.locator('li').count()
    expect(count).toBeGreaterThanOrEqual(2)
    for (let n = 1; n < count; n++) {
      if (n % 2) await p.locator('.carouselNext').click()
      else await p.locator('.carouselNext').press('Enter')
      await expect(carousel).toHaveAttribute('rel', String(n))
      await page.waitForTimeout(350)
      expect(await carousel.evaluate((e) => parseFloat(getComputedStyle(e).left))).toBe(-315 * n)
    }
    await p.locator('.carouselNext').click()
    await expect(carousel).toHaveAttribute('rel', String(count - 1))
    for (let n = count - 2; n >= 0; n--) {
      await p.locator('.carouselPrev').press(' ')
      await expect(carousel).toHaveAttribute('rel', String(n))
      await page.waitForTimeout(350)
    }
    await p.locator('.carouselPrev').click()
    await expect(carousel).toHaveAttribute('rel', '0')
    await snap('native product' + (i + 1) + ' original3D flip and allcarousel boundaries')
    await p.locator('.flip-back').click()
    await expect(make).not.toHaveClass(/flip180/)
    await page.waitForTimeout(500)
    await expect(p.locator('.product-front')).toBeVisible()
  }
  async function addFront(i) {
    const p = products.nth(i),
      title = await p.locator('.product_name').textContent(),
      before = await $('#cart .cart-item').count()
    await p.scrollIntoViewIfNeeded()
    await p.locator('.add_to_cart').press('Enter')
    await expect($('.floating-cart')).toHaveCount(1)
    await expect.poll(() => $('#cart .cart-item').count()).toBe(before + 1)
    await expect($('.floating-cart')).toHaveCount(0)
    await expect($('#cart .cart-item').last().locator('span')).toHaveText(title)
    await expect($('#cart .empty')).toBeHidden()
    await expect($('#checkout')).toBeVisible()
    await snap('native front cartflight+1000ms actualappend title ' + title)
  }
  await addFront(0)
  await addFront(7)
  await $('.largeGrid a').click()
  await expect($('.product.large')).toHaveCount(8)
  await page.waitForTimeout(1100)
  const large = products.nth(1)
  await large.locator('.add-cart-large').scrollIntoViewIfNeeded()
  await expect(large.locator('.info-large')).toBeVisible()
  await large.locator('.carouselNext').click()
  await expect(large.locator('.carousel-container')).toHaveAttribute('rel', '1')
  await page.waitForTimeout(350)
  const largeSrc = await large.locator('.carousel-container img').nth(1).getAttribute('src'),
    largeTitle = await large.locator('.info-large h4').textContent()
  await large.locator('.add-cart-large').click()
  await expect($('.floating-cart')).toHaveCount(1)
  await expect($('#cart .cart-item')).toHaveCount(3)
  await expect($('#cart .cart-item').last().locator('span')).toHaveText(largeTitle)
  await expect($('#cart .cart-item').last().locator('img')).toHaveAttribute('src', largeSrc)
  await snap('native largeview selectedcarousel image and exactcartappend')
  await $('.smallGrid a').click()
  await expect($('.product.large')).toHaveCount(0)
  await page.waitForTimeout(1100)
  for (let n = 2; n >= 0; n--) {
    const del = $('#cart .cart-item .delete-item').first()
    await del.scrollIntoViewIfNeeded()
    if (n % 2) await del.press('Enter')
    else await del.click()
    await expect($('#cart .cart-item')).toHaveCount(n)
  }
  await expect($('#cart .empty')).toBeVisible()
  await expect($('#checkout')).toBeHidden()
  await snap('native3deletions emptyandcheckout actualrestore')
  await products.nth(0).scrollIntoViewIfNeeded()
  await products.nth(0).locator('.view_gallery').press('Enter')
  await expect(products.nth(0).locator('.make3D')).toHaveClass(/flip180/)
  await page.waitForTimeout(650)
  await products.nth(0).locator('.carouselNext').click()
  await page.waitForTimeout(400)
  await snap('final repeat originalcardflip+next')
  row.check =
    'original8products-nativekeyboard-threeD50-150-100ms-phases-all8carousel315px-allslides-nextmax-prevmin-300mslock-frontcart0and7-cloneflight800plus200ms-1000msactualappend-exactnames-largeview-selectedslide-src-cartappend-native3deletions300ms-empty-checkoutfade-restore-smallgrid-nativecheckboxUI-only-sameofficialjQ222-own8garmentSVG-noactualfiltercheckoutcommerceclaim'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V130' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V130:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
