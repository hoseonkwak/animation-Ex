/* global console, document, innerWidth, getComputedStyle */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5335)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V66_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v66-preview'),
  catalog = JSON.parse(await readFile(stage + '/catalog.json'))
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const report = {
  checkedAt: new Date().toISOString(),
  basis:
    'source-bound-original-svg-filter-timeline-card-flip-and-download-with-official-local-gsap',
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
report.authoredRuntimeContracts = []
for (const plan of plans) {
  const binding = plan.offlineControlsRepairV65.authoredRuntimeSource,
    source = (await readFile('apps/lab/' + binding.path, 'utf8')).replaceAll('\r\n', '\n')
  expect(hash(source)).toBe(binding.sha256)
  report.authoredRuntimeContracts.push({
    slug: plan.slug,
    ...binding,
    actualSha256: hash(source),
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
  row.originalAnimationAssetRecovered = false
  row.reconstructionBasis =
    'Missing original JSON/Rive animation files are not recovered. Independently authored action-specific SVG and native motion are explicitly labeled; original shell/CSS and documented interaction meaning are retained.'
  if (row.slug.includes('zyf')) {
    await expect($('#animationWindow')).toHaveAttribute('aria-pressed', 'false')
    await expect($('.local-egg-switch')).toBeVisible()
    await expect($('.local-white-body path')).toHaveCount(2)
    await $('#animationWindow').click()
    await page.waitForTimeout(180)
    await expect($('.local-white-body')).toHaveCSS('animation-name', 'local-egg-flip')
    row.assertions.push({ nativeClickFlipAnimation: true })
    await capture(page, row)
    await page.waitForTimeout(700)
    await expect($('#animationWindow')).toHaveAttribute('aria-pressed', 'true')
    await expect($('.eggGroup')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 73, 0)')
    await $('#animationWindow').focus()
    await page.keyboard.press('Space')
    await page.waitForTimeout(900)
    await expect($('#animationWindow')).toHaveAttribute('aria-pressed', 'false')
    await expect($('.eggGroup')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
    row.assertions.push({ spaceReversed: true })
    await capture(page, row)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(900)
    await expect($('.eggGroup')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 73, 0)')
    await capture(page, row)
    row.check =
      'unrecovered-lottie-json-explicit-new-authored-fried-egg-svg-native-click-white-flip-yolk-slide73-space-reverse-enter-repeat-no-original-recovery-claim'
  } else {
    await $('.search-input').click()
    await page.waitForTimeout(450)
    await page.mouse.move(5, 5)
    await expect($('.local-icon')).toHaveCount(5)
    await expect($('canvas')).toHaveCount(0)
    const kinds = [
      ['comment', '.local-dot', 'local-comment-dot'],
      ['ask', '.local-spark', 'local-spark-turn'],
      ['delete', '.local-lid', 'local-delete-lid'],
      ['duplicate', '.local-copy', 'local-copy-shift'],
      ['link', '.local-chain', 'local-chain-shift'],
    ]
    for (let i = 0; i < kinds.length; i++) {
      const [kind, part, animation] = kinds[i],
        button = $('.menu-btn').nth(i),
        shape = button.locator(part).first()
      await button.hover()
      await page.waitForTimeout(220)
      await expect(shape).toHaveCSS('animation-name', animation)
      const transform = await shape.evaluate((e) => getComputedStyle(e).transform)
      expect(transform).not.toBe('none')
      row.assertions.push({ kind, animation, transform })
      await capture(page, row)
      await page.mouse.move(5, 5)
      await page.waitForTimeout(100)
      await expect(shape).toHaveCSS('animation-name', 'none')
    }
    await $('.search-input').fill('copy')
    await page.waitForTimeout(450)
    await expect($('.menu-item:not([hidden])')).toHaveCount(1)
    await expect($('.menu-item:not([hidden]) .menu-label')).toHaveText(/Copy link/i)
    await $('.search-input').press('ArrowDown')
    await expect($('.menu-item:not([hidden]) button')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect($('.local-action-note')).toContainText(/Copy link/i)
    await capture(page, row)
    await $('.search-input').fill('zzzz')
    await expect($('.menu-item:not([hidden])')).toHaveCount(0)
    await expect($('.local-action-note')).toContainText('일치하는 액션이 없습니다')
    await $('.search-input').press('Escape')
    await expect($('.search-input')).toHaveAttribute('aria-expanded', 'false')
    await $('.search-input').fill('')
    await page.waitForTimeout(450)
    await expect($('.menu-item:not([hidden])')).toHaveCount(5)
    await $('.menu-btn').first().hover()
    await page.waitForTimeout(250)
    await capture(page, row)
    row.assertions.push({
      nativeSearchFilterCopyThenNoResultsClear: true,
      arrowEnterDemoOnly: true,
      escapeClosed: true,
    })
    row.check =
      'unrecovered-five-rive-files-explicit-new-meaning-specific-svg-comment-spark-trash-duplicate-chain-real-hover-reset-filter-arrow-enter-local-demo-escape-no-ai-delete-clipboard-or-recovery-claim'
  }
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V66' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V66:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
