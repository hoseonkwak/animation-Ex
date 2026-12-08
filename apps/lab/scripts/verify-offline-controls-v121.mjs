/* global console, document, innerWidth, getComputedStyle, React, ReactDOM, gsap, DOMMatrix */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5447)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V121_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v121-preview'),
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
    clients = $('.cpc-main>li').nth(2).locator(':scope>a'),
    services = $('.cpc-main>li').nth(3).locator(':scope>a'),
    subs = $('.cpc-sub')
  row.assertions = []
  await expect(subs).toHaveCount(2)
  await expect($('script[src*=react-dom]')).toHaveCount(1)
  async function assertMenu(index, active, label) {
    const sub = subs.nth(index)
    await expect
      .poll(() =>
        sub.evaluate((e) => ({
          height: e.getBoundingClientRect().height,
          scroll: e.scrollHeight,
          visibility: getComputedStyle(e).visibility,
          rotation: getComputedStyle(e.previousElementSibling.querySelector('.cpc-caret'))
            .transform,
          aria: e.previousElementSibling.getAttribute('aria-expanded'),
          tabs: [...e.querySelectorAll('a')].map((a) => a.tabIndex),
        })),
      )
      .toMatchObject({
        visibility: active ? 'visible' : 'hidden',
        aria: String(active),
        tabs: [active ? 0 : -1, active ? 0 : -1, active ? 0 : -1],
      })
    const state = await sub.evaluate((e) => ({
      height: e.getBoundingClientRect().height,
      scroll: e.scrollHeight,
      rotation: getComputedStyle(e.previousElementSibling.querySelector('.cpc-caret')).transform,
    }))
    if (active) {
      await expect
        .poll(() =>
          sub.evaluate((e) => Math.abs(parseFloat(getComputedStyle(e).height) - e.scrollHeight)),
        )
        .toBeLessThan(2)
      await expect
        .poll(() =>
          sub.evaluate((e) => {
            const m = new DOMMatrix(
              getComputedStyle(e.previousElementSibling.querySelector('.cpc-caret')).transform,
            )
            return Math.abs(m.a + 1) + Math.abs(m.b) + Math.abs(m.c) + Math.abs(m.d + 1)
          }),
        )
        .toBeLessThan(0.001)
    } else
      await expect
        .poll(() =>
          sub.evaluate((e) => {
            const s = getComputedStyle(e)
            return Math.abs(
              parseFloat(s.height) - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom),
            )
          }),
        )
        .toBeLessThan(1)
    row.assertions.push({ label, index, active, ...state })
    await capture(page, row)
  }
  await assertMenu(0, false, 'initial clients collapsed nonfocusable')
  await assertMenu(1, false, 'initial services collapsed nonfocusable')
  await clients.click()
  await assertMenu(0, true, 'native clients pointer elastic open')
  await services.press('Enter')
  await assertMenu(1, true, 'native services Enter independent open')
  await expect(subs.nth(0).locator('a')).toHaveCount(3)
  await expect(subs.nth(1).locator('a')).toHaveCount(3)
  await subs.nth(0).locator('a').first().click()
  await expect(clients).toHaveAttribute('aria-expanded', 'true')
  await clients.press(' ')
  await assertMenu(0, false, 'native Space Bounce close leaves services open')
  await assertMenu(1, true, 'services remains independent')
  await services.click()
  await page.waitForTimeout(70)
  await services.click()
  await assertMenu(1, true, 'rapid close reopen old onComplete canceled')
  await services.click()
  await assertMenu(1, false, 'native services repeated close')
  await clients.press('Enter')
  await assertMenu(0, true, 'final Enter repeat source caret and real source height')
  row.framework = await $('body').evaluate(() => ({
    react: React.version,
    reactDOMRender: typeof ReactDOM.render,
    gsap: gsap.version,
    submenuCounts: [...document.querySelectorAll('.cpc-sub')].map((e) => e.children.length),
  }))
  expect(row.framework.react).toBe('16.9.0')
  expect(row.framework.reactDOMRender).toBe('function')
  row.check =
    'original-recursive-react-menu-two-independent-submenus-native-pointer-Enter-Space-open-close-rapid-reopen-tween-cancellation-source-elastic-height-and-caret180-Bounce-close-hidden-tab-safety-desktoprow-mobilecolumn;local-official-React1690-DOM1690-GSAP315-ownCSSicons-no-live-anchor-destination-claim'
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
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V121' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V121:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
