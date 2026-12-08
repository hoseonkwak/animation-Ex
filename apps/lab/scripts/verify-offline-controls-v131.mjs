/* global console, document, innerWidth, getComputedStyle, DOMMatrix */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5467)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V131_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v131-preview'),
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
    pagination = $('.pagination__button')
  row.assertions = []
  await expect(pagination).toHaveCount(4)
  async function selected() {
    return $('.pagination').evaluate((e) =>
      [...e.children].findIndex((i) => i.classList.contains('pagination__item--active')),
    )
  }
  async function synced(index, label) {
    await expect(pagination.nth(index)).toHaveAttribute('aria-current', 'true')
    await expect
      .poll(() =>
        $('.ms--images .ms-track').evaluate(
          (e, i) => Math.abs(new DOMMatrix(getComputedStyle(e).transform).e + 700 * i),
          index,
        ),
      )
      .toBeLessThan(0.1)
    const v = await $('.sliders-container').evaluate((e, i) => {
      const get = (cls) => {
        const box = e.querySelector(cls),
          track = box.querySelector('.ms-track'),
          m = new DOMMatrix(getComputedStyle(track).transform)
        return {
          x: m.e,
          y: m.f,
          slides: [...track.children].map((s) => ({
            text: s.textContent.trim(),
            opacity: +getComputedStyle(s).opacity,
            scale: new DOMMatrix(getComputedStyle(s).transform).a,
          })),
        }
      }
      const photo = e.querySelectorAll('.ms--images .ms-slide__image')[i]
      return {
        index: i,
        images: get('.ms--images'),
        numbers: get('.ms--numbers'),
        titles: get('.ms--titles'),
        links: get('.ms--links'),
        imageScale: new DOMMatrix(getComputedStyle(photo).transform).a,
        pagination: [...e.querySelectorAll('.pagination__button')].map((b) =>
          b.getAttribute('aria-current'),
        ),
      }
    }, index)
    expect(Math.abs(v.images.x + 700 * index)).toBeLessThan(0.1)
    expect(Math.abs(v.numbers.x + 240 * index)).toBeLessThan(0.1)
    expect(Math.abs(v.titles.y - 170 * index)).toBeLessThan(0.1)
    expect(Math.abs(v.links.y + 60 * index)).toBeLessThan(0.1)
    expect(Math.abs(v.imageScale - 1)).toBeLessThan(0.001)
    expect(Math.abs(v.numbers.slides[index].scale - 1)).toBeLessThan(0.001)
    expect(v.numbers.slides[index].text).toBe('0' + (index + 1))
    expect(v.titles.slides[index].opacity).toBe(1)
    expect(v.links.slides[index].opacity).toBe(1)
    expect(v.titles.slides[index].text).toBe(
      ['King of the Ring Fight', 'Sound of Streets', 'Urban Fashion', 'Windy Sunset'][index],
    )
    for (let n = 0; n < 4; n++) expect(v.pagination[n]).toBe(String(n === index))
    row.assertions.push({ label, ...v })
    await capture(page, row)
    return v
  }
  await synced(0, 'initial4source-synced sliders')
  for (let i = 1; i < 4; i++) {
    if (i % 2) await pagination.nth(i).click()
    else await pagination.nth(i).press('Enter')
    await synced(i, 'native pagination ' + i)
  }
  const images = $('.ms--images')
  await images.press('ArrowRight')
  await synced(3, 'native lastboundary ArrowRight')
  await images.press('ArrowLeft')
  await synced(2, 'native ArrowLeft samepublicselect')
  await pagination.nth(0).press(' ')
  await synced(0, 'native Space reset')
  let touch
  if (row.width < 700) touch = await page.context().newCDPSession(page)
  async function fling(direction) {
    const i = await selected(),
      box = await $('.ms--images .ms-slide__image-container').nth(i).boundingBox(),
      left = Math.max(20, box.x + 20),
      right = Math.min(row.width - 20, box.x + box.width - 20),
      y = Math.max(30, Math.min(row.height - 90, box.y + box.height * 0.7)),
      from = direction < 0 ? right : left,
      to = direction < 0 ? left : right
    if (touch) {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ id: 1, x: from, y, radiusX: 2, radiusY: 2, force: 1 }],
      })
      for (let n = 1; n <= 8; n++) {
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [
            { id: 1, x: from + ((to - from) * n) / 8, y, radiusX: 2, radiusY: 2, force: 1 },
          ],
        })
        await page.waitForTimeout(16)
      }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else {
      await page.mouse.move(from, y)
      await page.mouse.down()
      await page.mouse.move(to, y, { steps: 8 })
      await page.mouse.up()
    }
    await page.waitForTimeout(1600)
    return selected()
  }
  const next = await fling(-1)
  expect(next).toBeGreaterThan(0)
  expect(next).toBeLessThan(4)
  await synced(next, 'native ' + (touch ? 'CDPtouch' : 'mouse') + ' momentumfling all4sync')
  await pagination.nth(3).click()
  await synced(3, 'native prepare reverse')
  const prev = await fling(1)
  expect(prev).toBeLessThan(3)
  expect(prev).toBeGreaterThanOrEqual(0)
  await synced(prev, 'native reverse momentumfling all4sync')
  await page.setViewportSize({ width: row.width + 70, height: row.height })
  await page.waitForTimeout(700)
  await synced(prev, 'native widthresize current4sync unchanged')
  await page.setViewportSize({ width: row.width, height: row.height })
  await pagination.nth(1).press('Enter')
  await synced(1, 'final native repeatedpagination')
  row.check =
    'originalMomentumSlider4instances-synced-horizontalimages700-numbers240-verticalreverseTitles170-links60-exacttrackmatrices-selectedimageScale1-numberScale1-opacities1-label0N-title-pagination-active-nativepointer-Enter-Space-Arrows-boundaries-native' +
    (touch ? 'CDPtouch' : 'mouse') +
    'momentumflings-bothdirections-resize-sourcephysicsunchanged-localofficialMIT008-explicitcompatibilitypin-own4SVG-no-livecasepagesclaim'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V131' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V131:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
