/* global console, document, innerWidth, getComputedStyle */
import { URL } from 'node:url'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_PARALLEL_CONTROLS_PLAN.json', 'utf8'),
).items
const catalog = JSON.parse(
  await readFile('apps/lab/.wrangler/controls-authored-preview/catalog.json', 'utf8'),
)
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const report = {
  checkedAt: new Date().toISOString(),
  basis: 'independent-authored-controls-real-clock-opaque-sandbox',
  complete: false,
  items: [],
  failures: [],
}
const browser = await chromium.launch()
const output = 'docs/evidence/SELF_HOSTED_PARALLEL_CONTROLS_BEHAVIOR.json'
async function save() {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n')
}
async function check(plan, scope, page) {
  const $ = (selector) => scope.locator(selector)
  switch (plan.index) {
    case 0:
      await $('#task').fill('새로운 연습')
      await $('#todo-form button').click()
      await expect($('#tasks li')).toHaveCount(2)
      await $('#tasks input').last().check()
      await expect($('#count')).toHaveText('남은 일 1개')
      page.semanticCapture = await page.locator('iframe').screenshot()
      await $('#tasks .remove').last().click()
      await expect($('#tasks li')).toHaveCount(1)
      return 'todo-add-complete-remove'
    case 1:
      await $('.arrows button').nth(1).click()
      await expect($('.arrows button').nth(1)).toHaveAttribute('aria-current', 'step')
      await expect($('#selected')).toHaveText('현재: 자료실')
      return 'arrow-breadcrumb-select'
    case 2:
      await $('#email').fill('motion@example.test')
      await $('#password').focus()
      await expect($('.mascot')).toHaveClass(/cover/)
      await $('#password').fill('Practice123')
      await $('#signup button').click()
      await expect($('#feedback')).toContainText('완료')
      return 'mascot-password-cover-and-validation'
    case 3:
      await $('.pills button').nth(2).click()
      await expect($('.pills button').nth(2)).toHaveAttribute('aria-current', 'page')
      await expect($('#page-status')).toHaveText('페이지 3')
      await $('.lines button').nth(1).click()
      await expect($('.lines button').nth(1)).toHaveAttribute('aria-current', 'page')
      return 'two-pagination-style-selections'
    case 4:
      await $('.dotted button').nth(2).click()
      await expect($('.dotted button').nth(2)).toHaveAttribute('aria-current', 'step')
      await $('.underlined button').nth(1).click()
      await expect($('.underlined button').nth(1)).toHaveAttribute('aria-current', 'step')
      return 'two-breadcrumb-styles-select'
    case 5:
      await $('[data-category="차"]').click()
      await expect($('#menu-items')).toContainText('얼그레이')
      await $('#menu-items button').first().click()
      await expect($('#cart')).toHaveText('선택한 메뉴 1개')
      await $('[data-category="디저트"]').click()
      await expect($('#menu-items')).toContainText('쿠키')
      return 'cafe-category-and-cart'
    case 6:
      await $('[name=cvv]').focus()
      await expect
        .poll(() => $('.credit').evaluate((e) => getComputedStyle(e).transform))
        .not.toBe('none')
      await $('[name=number]').focus()
      await expect
        .poll(() => $('.credit strong').evaluate((e) => getComputedStyle(e).color))
        .toBe('rgb(255, 235, 150)')
      return 'css-card-cvv-flip-and-focus-highlight'
    case 7:
      await $('[data-client=B]').click()
      await expect($('#client-detail h2')).toHaveText('Project Beta')
      await expect($('[data-client=B]')).toHaveAttribute('aria-pressed', 'true')
      return 'client-showcase-detail'
    case 8: {
      const before = await $('#email-button').boundingBox()
      await $('#email-button').click()
      await expect($('#email-button')).toHaveAttribute('aria-expanded', 'true')
      await expect
        .poll(async () => (await $('#email-button').boundingBox()).width - before.width)
        .toBeGreaterThan(150)
      return 'round-button-expands-email-notice'
    }
    case 9:
      await $('#delete-button').click()
      await expect($('#deletable')).toHaveClass('removed')
      await $('#restore').click()
      await expect($('#deletable')).not.toHaveClass('removed')
      return 'delete-expand-remove-restore'
    case 10:
      await $('#search-toggle').click()
      await expect($('#search-toggle')).toHaveAttribute('aria-expanded', 'true')
      await $('#query').fill('scroll')
      await $('#search-submit').click()
      await expect($('#search-result')).toHaveText('로컬 검색: scroll')
      return 'search-morph-and-query'
    case 11:
      await $('#menu-toggle').click()
      await expect($('#full-menu')).toHaveClass(/open/)
      await $('#full-menu button').first().click()
      await expect($('#menu-toggle')).toHaveAttribute('aria-expanded', 'false')
      await expect($('#menu-selection')).toHaveText('선택: 탐색')
      return 'fullscreen-menu-open-select-close'
    case 12: {
      const before = await $('#push-button').evaluate((e) => getComputedStyle(e).transform)
      await $('#push-button').click()
      await expect($('#push-count')).toHaveText('1회 눌렀습니다')
      await expect
        .poll(() => $('#push-button').evaluate((e) => getComputedStyle(e).transform))
        .not.toBe(before)
      return '3d-push-translates-and-counts'
    }
    case 13: {
      const box = await $('#pull-handle').boundingBox()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 95, { steps: 12 })
      await page.mouse.up()
      await expect($('#pull-handle')).toHaveAttribute('aria-expanded', 'true')
      await expect($('#pull-nav')).toHaveClass('open')
      return 'pointer-pull-opens-navigation'
    }
    case 14:
      await $('.tile').first().hover()
      await expect
        .poll(() =>
          $('.tile span')
            .first()
            .evaluate((e) => getComputedStyle(e).opacity),
        )
        .toBe('1')
      await $('.tile').first().click()
      await expect($('.tile').first()).toHaveAttribute('aria-pressed', 'true')
      return 'grid-hover-caption-and-selection'
    case 15:
      await $('#download').click()
      await expect
        .poll(() => $('.arrow').evaluate((e) => getComputedStyle(e).animationName))
        .toBe('download-arrow')
      return 'css-download-arrow-animates'
    case 16:
      await $('#next').click()
      await expect($('#slide-count')).toHaveText('2 / 3')
      page.semanticCapture = await page.locator('iframe').screenshot()
      await $('#previous').click()
      await expect($('#slide-count')).toHaveText('1 / 3')
      return 'hero-slider-next-previous'
    case 17:
      await $('#progress').click()
      await expect($('#progress-label')).toHaveText('완료 ✓', { timeout: 4000 })
      await expect($('#progress')).toHaveClass(/complete/)
      return 'progress-completes-to-tick'
    case 18:
      await $('#increment').click()
      await expect($('#counter-value')).toHaveText('현재 값 1')
      await expect($('.number-cube .front')).toHaveText('1')
      return 'cube-rotates-and-increments'
    case 19:
      await $('#card-stack').click()
      await expect($('#card-stack')).toHaveAttribute('aria-expanded', 'true')
      await expect
        .poll(() => $('.back-card').evaluate((e) => getComputedStyle(e).transform))
        .not.toBe('none')
      return 'stacked-cards-reveal'
    case 20:
      await $('#checked-password').fill('Practice123')
      await expect($('.criteria .valid')).toHaveCount(3)
      await expect($('#password-result')).toContainText('모든 조건')
      return 'password-three-criteria'
    case 21:
      await $('.choices label').nth(1).click()
      await expect($('[value=normal]')).toBeChecked()
      await expect
        .poll(() => $('.speed-demo i').evaluate((e) => getComputedStyle(e).animationDuration))
        .toBe('1.5s')
      return 'radio-controls-motion-speed'
    case 22: {
      const box = await $('.socials button').nth(1).boundingBox()
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await expect($('#social-status')).toHaveText('메일 버튼을 선택했습니다.')
      await expect
        .poll(() =>
          $('.socials button')
            .first()
            .evaluate((e) => getComputedStyle(e).animationName),
        )
        .toBe('float-button')
      return 'floating-social-choice'
    }
    case 23:
      await $('#glow').click()
      await expect($('#glow')).toHaveAttribute('aria-pressed', 'true')
      await expect($('#glow span')).toHaveText('빛 켜짐')
      await expect
        .poll(() => $('#glow').evaluate((e) => getComputedStyle(e).boxShadow))
        .not.toBe('none')
      return 'glow-button-lights-up'
    case 24:
      await $('#simple').click()
      await expect($('#simple-count')).toHaveText('클릭 1회')
      return 'simple-button-ripple-and-counter'
    case 25:
      await $('[aria-label="별 4점"]').click()
      await expect($('.rating:not(.hearts) [aria-pressed=true]')).toHaveCount(4)
      await $('[aria-label="하트 3점"]').click()
      await expect($('.hearts [aria-pressed=true]')).toHaveCount(3)
      return 'independent-star-heart-ratings'
    case 26:
      await $('#flip').click()
      await expect($('#flip')).toHaveAttribute('aria-pressed', 'true')
      await expect
        .poll(() => $('#flip').evaluate((e) => getComputedStyle(e).transform))
        .not.toBe('none')
      return 'two-face-flip-button'
    case 27:
      await $('#lock').click()
      await expect($('#lock span')).toHaveText('열림')
      page.semanticCapture = await page.locator('iframe').screenshot()
      await $('#lock').click()
      await expect($('#lock span')).toHaveText('잠김')
      return 'lock-unlock-both-directions'
    case 28:
      await $('#line-button').hover()
      await expect
        .poll(() => $('#line-button').evaluate((e) => getComputedStyle(e, '::before').transform))
        .toBe('matrix(1, 0, 0, 1, 0, 0)')
      await $('#line-button').click()
      await expect($('#line-button')).toHaveAttribute('aria-pressed', 'true')
      return 'four-border-lines-draw-on-hover'
    case 29:
      await $('#future').click()
      await expect($('#future-status')).toHaveText('스캔 실행 중')
      await expect
        .poll(() => $('#future').evaluate((e) => getComputedStyle(e, '::before').animationName))
        .toBe('scan-button')
      return 'futuristic-scan-activates'
    case 30:
      await $('.trash-control').click()
      await expect($('#removed')).toBeChecked()
      await expect
        .poll(() => $('.sample-row').evaluate((e) => getComputedStyle(e).opacity))
        .toBe('0')
      page.semanticCapture = await page.locator('iframe').screenshot()
      await $('.trash-control').click()
      await expect($('#removed')).not.toBeChecked()
      return 'css-delete-and-restore'
    case 31:
      await $('#collapse-all').click()
      await expect($('details[open]')).toHaveCount(0)
      await $('summary').first().click()
      await expect($('details[open]')).toHaveCount(1)
      return 'accordion-collapse-all-and-reopen'
    case 32:
      await $('#canvas-toggle').click()
      await expect($('.canvas-overlay')).toHaveClass(/open/)
      await expect
        .poll(() =>
          $('canvas').evaluate((e) =>
            Array.from(e.getContext('2d').getImageData(0, 0, e.width, e.height).data).some(
              (value) => value > 0,
            ),
          ),
        )
        .toBe(true)
      page.semanticCapture = await page.locator('iframe').screenshot()
      await $('#canvas-close').click()
      await expect($('#canvas-toggle')).toHaveAttribute('aria-expanded', 'false')
      return 'canvas-overlay-draws-and-closes'
    case 33:
      await $('#cyber-mode').click()
      await expect($('.cyber-panel')).toHaveClass(/boost/)
      await expect($('#cyber-status')).toContainText('BOOST')
      await expect
        .poll(() =>
          $('.bars i')
            .first()
            .evaluate((e) => getComputedStyle(e).animationDuration),
        )
        .toBe('0.45s')
      return 'cyber-boost-changes-animation-speed'
    case 34:
      await $('[data-message="1"]').click()
      await expect($('#message-detail h2')).toHaveText('연습 기록')
      await $('#message-back').click()
      await expect($('.messages')).toBeVisible()
      return 'inbox-detail-and-return'
    case 35:
      await $('#blog-more').click()
      await expect($('#blog-body')).toBeVisible()
      await expect($('#blog-more')).toHaveAttribute('aria-expanded', 'true')
      return 'blog-read-more-expands'
    case 36:
      await $('#card-details').click()
      await expect($('#projects')).toBeVisible()
      await expect($('#card-details')).toHaveAttribute('aria-expanded', 'true')
      return 'clean-card-projects-expand'
    case 37:
      await $('#new-tab').click()
      await expect($('.tab')).toHaveCount(2)
      await $('#address').fill('motion.example/practice')
      await $('#address-form button').click()
      await expect($('#web-title')).toHaveText('motion.example/practice')
      await expect($('.tab[aria-selected=true]')).toHaveCount(1)
      return 'browser-tab-and-local-address-navigation'
    case 38: {
      const start = await $('.drag-card').boundingBox(),
        end = await $('[data-zone=done]').boundingBox()
      await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
      await page.mouse.down()
      await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 15 })
      await page.mouse.up()
      await expect($('[data-zone=done] .drag-card')).toHaveCount(1)
      await expect($('#drop-status')).toHaveText('현재 위치: 완료')
      await $('#move-card').click()
      await expect($('[data-zone=todo] .drag-card')).toHaveCount(1)
      return 'pointer-drag-drop-and-keyboard-alternative'
    }
    default:
      throw Error('MISSING_SEMANTIC_PROBE')
  }
}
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
          await page.goto('http://127.0.0.1:5177/__verify__')
          const url = `http://127.0.0.1:5177/runtime/${plan.slug}/${item.version}/index.html`
          await page.locator('iframe').evaluate((element, url) => {
            element.src = url
          }, url)
          const frame = await (await page.locator('iframe').elementHandle()).contentFrame()
          await frame.waitForURL(url, { waitUntil: 'load' })
          const scope = page.frameLocator('iframe')
          await scope.locator('body').evaluate(() => document.fonts.ready.then(() => true))
          row.sandbox = await page.locator('iframe').getAttribute('sandbox')
          row.firstCaptureSha256 = hash(await page.locator('iframe').screenshot())
          row.check = await check(plan, scope, page)
          await page.waitForTimeout(300)
          row.finalCaptureSha256 = hash(await page.locator('iframe').screenshot())
          row.afterCaptureSha256 = hash(
            page.semanticCapture ?? (await page.locator('iframe').screenshot()),
          )
          row.surface = await scope.locator('body').evaluate((body) => ({
            text: body.innerText.length,
            viewport: innerWidth,
            documentWidth: document.documentElement.scrollWidth,
            bodyWidth: body.scrollWidth,
          }))
          row.nonblank = row.surface.text > 30
          row.overflow =
            row.surface.documentWidth > viewport.width + 2 ||
            row.surface.bodyWidth > viewport.width + 2
          row.passed =
            row.sandbox === 'allow-scripts' &&
            !row.errors.length &&
            row.nonblank &&
            !row.overflow &&
            row.firstCaptureSha256 !== row.afterCaptureSha256
          if (!row.passed) row.failureCode = 'CONTENT_OR_OVERFLOW_OR_ERRORS_OR_NO_CHANGE'
        } catch (error) {
          row.failureCode = error.message.split('\n').slice(0, 4).join(' ')
        } finally {
          await page.close()
        }
        report.items.push(row)
        if (!row.passed)
          report.failures.push({
            slug: plan.slug,
            run,
            width: viewport.width,
            failureCode: row.failureCode,
            errors: row.errors,
            overflow: row.overflow,
          })
        console.log(
          plan.index,
          plan.slug,
          run,
          viewport.width,
          row.passed ? 'PASS' : 'FAIL',
          row.failureCode ?? '',
        )
        await save()
      }
  report.complete = true
  report.passed = report.items.filter((item) => item.passed).length
  await save()
  console.log('Controls:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
