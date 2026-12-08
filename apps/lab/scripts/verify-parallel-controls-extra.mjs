/* global console, document, innerWidth */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_PARALLEL_CONTROLS_EXTRA_PLAN.json', 'utf8'),
).items
const catalog = JSON.parse(
  await readFile('apps/lab/.wrangler/controls-extra-preview/catalog.json', 'utf8'),
)
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const report = {
  checkedAt: new Date().toISOString(),
  basis: 'independent-controls-extra-real-input-opaque-sandbox',
  complete: false,
  items: [],
  failures: [],
}
const browser = await chromium.launch()
try {
  for (let run = 1; run <= 2; run++)
    for (const plan of plans)
      for (const viewport of [
        { width: 1280, height: 800 },
        { width: 390, height: 844 },
      ]) {
        const item = catalog[plan.slug],
          row = {
            slug: plan.slug,
            version: item.version,
            sourceSignature: plan.sourceSignature,
            artifactSha256: hash(JSON.stringify(item.hashes)),
            ...viewport,
            run,
            passed: false,
            errors: [],
          },
          page = await browser.newPage({ viewport })
        page.setDefaultTimeout(5000)
        page.on('pageerror', (error) => row.errors.push(error.message))
        page.on('console', (message) => {
          if (message.type() === 'error') row.errors.push(message.text())
        })
        page.on('response', (response) => {
          if (response.status() >= 400)
            row.errors.push('HTTP_' + response.status() + ': ' + response.url())
        })
        await page.route('**/*', (route) =>
          new URL(route.request().url()).hostname === '127.0.0.1'
            ? route.continue()
            : route.abort(),
        )
        try {
          await page.goto('http://127.0.0.1:5179/__verify__')
          const url = `http://127.0.0.1:5179/runtime/${plan.slug}/${item.version}/index.html`
          await page.locator('iframe').evaluate((element, url) => {
            element.src = url
          }, url)
          const frame = await (await page.locator('iframe').elementHandle()).contentFrame()
          await frame.waitForURL(url, { waitUntil: 'load' })
          const scope = page.frameLocator('iframe'),
            $ = (selector) => scope.locator(selector)
          row.sandbox = await page.locator('iframe').getAttribute('sandbox')
          row.firstCaptureSha256 = hash(await page.locator('iframe').screenshot())
          if (plan.slug === 'bulk-01m4wq12npa24qbdcq0ab06h2d') {
            await expect($('.result-card')).toHaveCount(12)
            await $('#offline-query').fill('바다')
            await $('#offline-search').click()
            await expect($('.result-card')).toHaveCount(3)
            await $('.result-card').first().click()
            await expect($('#search-heading')).toHaveText('바다의 순간 1')
            await expect($('.result-card[aria-pressed=true]')).toHaveCount(1)
            await $('[data-query="도시"]').click()
            await expect($('.result-card')).toHaveCount(3)
            await expect($('.result-card').first()).toContainText('도시')
            await $('#offline-query').fill('존재하지 않는 검색어')
            await $('#offline-query').press('Enter')
            await expect($('.result-card')).toHaveCount(0)
            await expect($('#result-count')).toContainText('검색 결과가 없습니다')
            row.afterCaptureSha256 = hash(await page.locator('iframe').screenshot())
            await $('#search-reset').click()
            await expect($('.result-card')).toHaveCount(12)
            row.check = 'local-search-filters-selects-background-handles-empty-and-resets'
          } else {
            await expect($('#city-name')).toHaveText('서울')
            await $('#city-query').fill('부산')
            await $('#find-city').click()
            await expect($('#city-name')).toHaveText('부산')
            await expect($('#temperature')).toHaveText('19°C')
            await expect($('.current-weather')).toHaveClass(/rainy/)
            await $('#unit').click()
            await expect($('#temperature')).toHaveText('66°F')
            await $('[data-city="도쿄"]').click()
            await expect($('#temperature')).toHaveText('75°F')
            await $('.note-card input').first().check()
            await $('.note-card input').nth(1).check()
            await expect($('#note-count')).toHaveText('완료 2 / 2')
            await $('#focus-mode').click()
            await expect($('.weather-dashboard')).toHaveClass(/focused/)
            await expect($('#focus-mode')).toHaveAttribute('aria-pressed', 'true')
            row.afterCaptureSha256 = hash(await page.locator('iframe').screenshot())
            row.check = 'sample-city-search-weather-unit-forecast-notes-and-focus-widget'
          }
          row.surface = await scope.locator('body').evaluate((body) => ({
            text: body.innerText.length,
            documentWidth: document.documentElement.scrollWidth,
            bodyWidth: body.scrollWidth,
            viewport: innerWidth,
          }))
          row.overflow =
            row.surface.documentWidth > viewport.width + 2 ||
            row.surface.bodyWidth > viewport.width + 2
          row.passed =
            row.sandbox === 'allow-scripts' &&
            !row.errors.length &&
            !row.overflow &&
            row.surface.text > 30 &&
            row.firstCaptureSha256 !== row.afterCaptureSha256
        } catch (error) {
          row.failureCode = error.message.split('\n').slice(0, 4).join(' ')
        } finally {
          await page.close()
        }
        report.items.push(row)
        if (!row.passed) report.failures.push(row)
        console.log(
          plan.slug,
          run,
          viewport.width,
          row.passed ? 'PASS' : 'FAIL',
          row.failureCode ?? '',
        )
        await writeFile(
          'docs/evidence/SELF_HOSTED_PARALLEL_CONTROLS_EXTRA_BEHAVIOR.json',
          JSON.stringify(report, null, 2) + '\n',
        )
      }
  report.complete = true
  report.passed = report.items.filter((item) => item.passed).length
  await writeFile(
    'docs/evidence/SELF_HOSTED_PARALLEL_CONTROLS_EXTRA_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('Extra controls:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
