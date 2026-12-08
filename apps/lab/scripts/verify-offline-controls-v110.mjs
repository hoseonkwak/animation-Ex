/* global console, document, innerWidth, columnGrids, boardGrid, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5425)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V110_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v110-preview'),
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
report.officialVendorContracts = []
for (const plan of plans) {
  const vendor = plan.offlineControlsRepairV65.dependencyBindings[0],
    bytes = await readFile('apps/lab/' + vendor.provenancePath)
  expect(hash(bytes)).toBe(vendor.provenanceSha256)
  const provenance = JSON.parse(bytes)
  expect(provenance.version).toBe('0.9.5')
  expect(provenance.license).toBe('MIT')
  expect(provenance.members.filter((m) => m.path.endsWith('LICENSE.md'))).toHaveLength(6)
  expect(provenance.packaged.runtimeSha256).toBe(vendor.sha256)
  expect(provenance.packaged.combinedOriginalLicenseSha256).toBe(vendor.licenseSha256)
  const original = await readFile(
      'apps/lab/content/reconstruction-dependencies/' + vendor.directory + '/muuri.original.min.js',
      'utf8',
    ),
    patched = await readFile(
      'apps/lab/content/reconstruction-dependencies/' + vendor.directory + '/muuri.min.js',
      'utf8',
    ),
    d = provenance.derivative
  expect(hash(original)).toBe(d.originalSha256)
  expect(hash(patched)).toBe(d.outputSha256)
  expect(original.split(d.before)).toHaveLength(2)
  expect(patched).toBe(original.replace(d.before, d.after))
  expect(d.after).toBe('ii.defaultPacker=new Fe(0)')
  expect(d.policyWidened).toBe(false)
  expect(
    hash(
      await readFile(
        'apps/lab/content/reconstruction-dependencies/' + vendor.directory + '/NOTICE.txt',
      ),
    ),
  ).toBe(d.noticeSha256)
  report.officialVendorContracts.push({ slug: plan.slug, ...provenance, passed: true })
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
  await expect($('.board-item')).toHaveCount(15)
  expect(await $('body').evaluate(() => typeof document.createElement('div').animate)).toBe(
    'function',
  )
  async function grids() {
    return $('body').evaluate(() =>
      columnGrids.map((g) => ({
        class: g
          .getElement()
          .closest('.board-column')
          .className.replace(/muuri[^ ]*/g, '')
          .trim(),
        items: g.getItems().map((i) => i.getElement().textContent.trim()),
        actualLayout: g.getItems().map((i) => {
          const e = i.getElement(),
            pos = i.getPosition(),
            matrix = new document.defaultView.DOMMatrix(getComputedStyle(e).transform)
          return {
            text: e.textContent.trim(),
            apiLeft: pos.left,
            apiTop: pos.top,
            matrixX: matrix.m41,
            matrixY: matrix.m42,
          }
        }),
        dragging: g.getItems().some((i) => i.isDragging()),
      })),
    )
  }
  async function transfer(number, from, to) {
    const item = $(from + ' .board-item-content').filter({
        hasText: new RegExp('Item #' + number + '$'),
      }),
      source = await item.boundingBox(),
      target = await $(to + ' .board-column-content-wrapper').boundingBox()
    row.assertions.push({
      attempt: number,
      from,
      to,
      source,
      target,
      hitAtStart: await $('body').evaluate(
        (e, p) => document.elementFromPoint(p.x, p.y)?.outerHTML,
        { x: source.x + source.width / 2, y: source.y + source.height / 2 },
      ),
    })
    await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2)
    await page.mouse.down()
    await page.waitForTimeout(80)
    await page.mouse.move(source.x + source.width / 2 + 15, source.y + source.height / 2 + 6, {
      steps: 4,
    })
    await page.waitForTimeout(180)
    await page.mouse.move(target.x + target.width / 2, target.y + 55, { steps: 25 })
    await page.waitForTimeout(550)
    await page.mouse.up()
    await page.waitForTimeout(650)
    await expect(
      $(to + ' .board-item-content').filter({ hasText: new RegExp('Item #' + number + '$') }),
    ).toHaveCount(1)
    const state = await grids()
    expect(state.flatMap((g) => g.items)).toHaveLength(15)
    expect(new Set(state.flatMap((g) => g.items)).size).toBe(15)
    expect(state.some((g) => g.dragging)).toBe(false)
    for (const grid of state)
      for (const item of grid.actualLayout) {
        expect(item.matrixX).toBeCloseTo(item.apiLeft, 1)
        expect(item.matrixY).toBeCloseTo(item.apiTop, 1)
      }
    row.assertions.push({
      actualNativeInput: 'physical Muuri cross-grid item drag',
      number,
      from,
      to,
      state,
    })
    await capture(page, row)
  }
  await transfer(1, '.todo', '.working')
  await transfer(6, '.working', '.done')
  await transfer(1, '.working', '.todo')
  const before = await $('body').evaluate(() =>
    boardGrid
      .getItems()
      .map((i) =>
        i.getElement().classList.contains('todo')
          ? 'todo'
          : i.getElement().classList.contains('working')
            ? 'working'
            : 'done',
      ),
  )
  const head = await $('.todo .board-column-header').boundingBox(),
    dest = await $('.done .board-column-header').boundingBox()
  await page.mouse.move(head.x + head.width / 2, head.y + head.height / 2)
  await page.mouse.down()
  await page.mouse.move(dest.x + dest.width / 2, dest.y + dest.height / 2, { steps: 30 })
  await page.waitForTimeout(650)
  await page.mouse.up()
  await page.waitForTimeout(700)
  const after = await $('body').evaluate(() =>
    boardGrid
      .getItems()
      .map((i) =>
        i.getElement().classList.contains('todo')
          ? 'todo'
          : i.getElement().classList.contains('working')
            ? 'working'
            : 'done',
      ),
  )
  expect(after).not.toEqual(before)
  expect([...after].sort()).toEqual([...before].sort())
  row.assertions.push({
    actualNativeInput: 'original column header native drag reorder',
    before,
    after,
  })
  await capture(page, row)
  await page.setViewportSize({ width: row.width, height: 380 })
  await page.waitForTimeout(700)
  const wrapper = $('.done .board-column-content-wrapper')
  expect(await wrapper.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(true)
  const scrollBefore = await wrapper.evaluate((e) => e.scrollTop),
    first = $('.done .board-item-content').filter({ hasText: /Item #6$/ }),
    source = await first.boundingBox(),
    edge = await wrapper.boundingBox()
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2)
  await page.mouse.down()
  await page.mouse.move(source.x + source.width / 2 + 12, source.y + source.height / 2 + 8, {
    steps: 4,
  })
  await page.waitForTimeout(150)
  await page.mouse.move(edge.x + edge.width / 2, edge.y + edge.height - 5, { steps: 20 })
  await expect
    .poll(() => wrapper.evaluate((e) => e.scrollTop), { timeout: 4000 })
    .toBeGreaterThan(scrollBefore + 10)
  const scrollAfter = await wrapper.evaluate((e) => e.scrollTop)
  await page.mouse.up()
  await page.waitForTimeout(650)
  row.assertions.push({
    actualNativeInput: 'hold actual dragged item at native scroll-container bottom edge',
    shortViewportHeight: 380,
    scrollBefore,
    scrollAfter,
    originalAutoScrollTargetUsed: true,
  })
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(700)
  expect((await grids()).flatMap((g) => g.items)).toHaveLength(15)
  await capture(page, row)
  row.check =
    'original-Muuri095-grid-drag-behaviors-mainthread-layout-deferred-three-column15cards-real-crossgrid-pointerdrag-return-unique15-header-columnreorder-and-native-bottomedge-dragautoscroll-in-shortviewport-restored;officialsameversionMIT-six-original-licensefiles-nativeElementAnimate-no-polyfill'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V110' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V110:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
