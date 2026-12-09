/* global document, getComputedStyle, console, URL, innerWidth, innerHeight, gsap */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v18-stage'),
  folder = path.join(app, '.wrangler/root-ten-v18-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1018_PLAN.json'),
    'utf8',
  ),
)
const sha = (x) => createHash('sha256').update(x).digest('hex')
let base
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
}
const server = createServer(async (req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405)
      res.end()
      return
    }
    const url = new URL(req.url, base)
    if (url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html' })
      res.end(
        '<style>html,body{margin:0;width:100%;height:100%}iframe{width:100%;height:100%;display:block;border:0}</style><iframe sandbox="allow-scripts"></iframe>',
      )
      return
    }
    const [, , slug, version, ...rest] = url.pathname.split('/'),
      item = catalog[slug]
    const file = rest.join('/') ? '/' + rest.join('/') : '/index.html'
    if (!item || item.version !== version || !item.files.includes(file)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': internalPreviewPolicy(
        base + '/runtime/' + slug + '/' + version + '/',
        [],
        false,
      ),
    })
    res.end(
      req.method === 'HEAD'
        ? undefined
        : await readFile(path.join(stage, 'runtime', slug, version, file)),
    )
  } catch (error) {
    res.writeHead(500)
    res.end(error.message)
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
base = 'http://127.0.0.1:' + server.address().port
const report = {
  checkedAt: new Date().toISOString(),
  complete: false,
  networkPolicy: {
    allowedOrigin: base,
    allowedMethods: ['GET', 'HEAD'],
    allOtherNetworkBlocked: true,
  },
  items: [],
}
const browser = await chromium.launch()
try {
  for (const itemPlan of plan.items) {
    const { slug } = itemPlan,
      item = catalog[slug]
    for (const f of item.hashes) {
      if (sha(await readFile(path.join(stage, 'runtime', slug, item.version, f.path))) !== f.sha256)
        throw Error('PACKAGED_SHA_MISMATCH')
    }
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ])
      for (const run of [1, 2]) {
        const page = await browser.newPage({ viewport }),
          errors = [],
          blocked = []
        page.on('pageerror', (e) => {
          errors.push(e.message)
          console.log('RUNTIME_ERROR', e.message)
        })
        await page.route('**/*', async (route) => {
          const r = route.request()
          if (new URL(r.url()).origin === base && ['GET', 'HEAD'].includes(r.method()))
            return route.continue()
          blocked.push(r.url())
          return route.abort()
        })
        await page.goto(base)
        await page
          .locator('iframe')
          .evaluate(
            (el, src) => (el.src = src),
            '/runtime/' +
              slug +
              '/' +
              item.version +
              '/' +
              (item.entryDocument === 'directory' ? '' : 'index.html'),
          )
        const scope = page.frameLocator('iframe')
        await scope.locator('body').waitFor()
        await page.waitForTimeout(500)
        let before, after

        const smooth = slug === 'bulk-01m36eaq2h6nfs3bsatpadp56p'
        let observation, check
        await page.waitForTimeout(1200)
        before = await page.screenshot()
        if (smooth) {
          const state = () =>
            scope.locator('.slideshow').evaluate((el) => ({
              active: el.swiper.realIndex,
              speed: el.swiper.params.speed,
              delay: el.swiper.params.autoplay.delay,
              letters: [...el.querySelector('.swiper-slide-active .slide-title').children].map(
                (x) => ({
                  opacity: Number(getComputedStyle(x).opacity),
                  y: gsap.getProperty(x, 'y'),
                }),
              ),
              imageX: gsap.getProperty(el.querySelector('.swiper-slide-active .slide-image'), 'x'),
              image: getComputedStyle(el.querySelector('.swiper-slide-active .slide-image'))
                .backgroundImage,
              pagination: [...el.querySelectorAll('.slideshow-pagination-item')].findIndex((x) =>
                x.classList.contains('active'),
              ),
            }))
          const initial = await state()
          await expect
            .poll(async () => (await state()).active, { timeout: 5500 })
            .not.toBe(initial.active)
          const automatic = await state()
          await scope.locator('.slideshow').evaluate((el) => el.swiper.autoplay.stop())
          await page.waitForTimeout(1900)
          const states = []
          for (const selector of [
            '.slideshow-navigation-button.next',
            '.slideshow-navigation-button.prev',
            '.slideshow-pagination-item:first-child',
          ]) {
            await scope.locator(selector).click()
            await page.waitForTimeout(1900)
            const s = await state()
            expect(s.speed).toBe(500)
            expect(s.delay).toBe(3000)
            expect(Math.abs(Number(s.imageX))).toBeLessThan(0.2)
            expect(s.letters.length).toBeGreaterThan(9)
            expect(s.letters.every((x) => x.opacity > 0.99 && Math.abs(Number(x.y)) < 0.1)).toBe(
              true,
            )
            expect(s.image).toContain('/runtime/')
            expect(s.pagination).toBe(s.active)
            states.push(s)
          }
          expect(states[0].active).toBe((automatic.active + 1) % 3)
          expect(states[1].active).toBe(automatic.active)
          expect(states[2].active).toBe(0)
          await page.mouse.move(viewport.width * 0.8, viewport.height * 0.45)
          await page.mouse.down()
          await page.mouse.move(viewport.width * 0.15, viewport.height * 0.45, { steps: 15 })
          await page.mouse.up()
          await page.waitForTimeout(1900)
          const dragged = await state()
          expect(dragged.active).toBe(1)
          after = await page.screenshot()
          await scope.locator('.slideshow-navigation-button.prev').focus()
          await page.keyboard.press('Enter')
          await page.waitForTimeout(1900)
          expect((await state()).active).toBe(0)
          observation = {
            initial,
            automatic,
            states,
            dragged,
            inspectionAutoplayStoppedAfterActualTimerAdvance: true,
          }
          check =
            'source-three-slide3000ms-autoplay500ms-swipe-directional-title-stagger-and1500ms-background200px-return-native-next-prev-pagination-drag-keyboard'
        } else {
          const container = scope.locator('.rfa-slide-container--chapter-select'),
            state = () =>
              container.evaluate((el) => {
                const s = el.swiper,
                  r = el.getBoundingClientRect(),
                  active = el.querySelector('.swiper-slide-active'),
                  h = active.querySelector('h1,h3').getBoundingClientRect()
                return {
                  active: s.activeIndex,
                  count: s.slides.length,
                  slideWidth: active.getBoundingClientRect().width,
                  container: { x: r.x, right: r.right },
                  heading: { x: h.x, y: h.y, right: h.right, bottom: h.bottom },
                  translate: s.translate,
                  centered: s.params.centeredSlides,
                  space: s.params.spaceBetween,
                }
              })
          const initial = await state()
          console.log('CHAPTER_INITIAL', JSON.stringify(initial))
          expect(initial.count).toBe(6)
          await scope.locator('.rfa-hp-btn').press('ArrowRight')
          await page.waitForTimeout(800)
          expect((await state()).active).toBe(1)
          const states = []
          for (let n = 1; n < 6; n++) {
            await scope.locator('.swiper-pagination-bullet').nth(n).click()
            await page.waitForTimeout(800)
            const s = await state()
            expect(s.active).toBe(n)
            expect(s.heading.x).toBeGreaterThanOrEqual(-1)
            expect(s.heading.right).toBeLessThanOrEqual(viewport.width + 1)
            expect(s.heading.y).toBeGreaterThanOrEqual(0)
            expect(s.heading.bottom).toBeLessThanOrEqual(viewport.height)
            states.push(s)
          }
          after = await page.screenshot()
          await scope.locator('#sliiider-toggle').click()
          await page.waitForTimeout(1100)
          await expect(scope.locator('.sliding-menu')).toHaveClass(/motion-menu-open/)
          await scope.locator('.sliding-menu > a').first().click()
          await page.waitForTimeout(1100)
          expect((await state()).active).toBe(1)
          await expect(scope.locator('.sliding-menu')).not.toHaveClass(/motion-menu-open/)
          await scope.locator('.swiper-slide-active .button').click()
          await expect(scope.locator('.motion-chapter-content')).toBeVisible()
          await expect(scope.locator('.motion-chapter-content h2')).toHaveText('Morning Light')
          await page.keyboard.press('Escape')
          await expect(scope.locator('.motion-chapter-content')).toBeHidden()
          await page.mouse.move(viewport.width * 0.8, viewport.height * 0.4)
          await page.mouse.down()
          await page.mouse.move(viewport.width * 0.1, viewport.height * 0.4, { steps: 18 })
          await page.mouse.up()
          await page.waitForTimeout(900)
          expect((await state()).active).toBe(2)
          observation = {
            initial,
            states,
            menu900msNativeOpenAndSelect: true,
            newSampleChapterNotOriginalRecovery: true,
            nativeDragAdvanced: 2,
          }
          check =
            'source-six-chapter-centered-desktop-single-mobile-swiper-native-keyboard-drag-all-pagination-and900ms-native-menu-new-explicit-sample-chapter-open-close'
        }
        const first = PNG.sync.read(before),
          last = PNG.sync.read(after)
        if (first.width !== last.width || first.height !== last.height)
          throw Error('CAPTURE_SIZE_CHANGED')
        const changedPixelRatio =
          pixelmatch(first.data, last.data, null, first.width, first.height, { threshold: 0.1 }) /
          (first.width * first.height)
        expect(changedPixelRatio).toBeGreaterThan(0.005)
        const geometry = await scope.locator('body').evaluate((body) => ({
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: body.scrollWidth,
          documentHeight: document.documentElement.scrollHeight,
          bodyHeight: body.scrollHeight,
          width: innerWidth,
          height: innerHeight,
        }))
        const overflow = Math.max(geometry.documentWidth, geometry.bodyWidth) > viewport.width + 2
        expect(overflow).toBe(false)
        expect(errors).toEqual([])
        expect(blocked).toEqual([])
        const stem = slug + '-' + viewport.width + '-' + run
        await writeFile(path.join(folder, stem + '-before.png'), before)
        await writeFile(path.join(folder, stem + '-after.png'), after)
        report.items.push({
          slug,
          version: item.version,
          sourceSignature: itemPlan.sourceSignature,
          artifactSha256: sha(JSON.stringify(item.hashes)),
          ...viewport,
          run,
          passed: true,
          errors,
          blocked,
          overflow,
          geometry,
          sandbox: 'allow-scripts',
          firstCaptureSha256: sha(before),
          afterCaptureSha256: sha(after),
          changedPixelRatio,
          check,
          observation,
        })
        console.log(slug, viewport.width, run, 'passed', changedPixelRatio)
        await page.close()
      }
  }
  report.complete = true
  await writeFile(path.join(folder, 'BEHAVIOR.json'), JSON.stringify(report, null, 2) + '\n')
  console.log('root native runs', report.items.length)
} catch (error) {
  report.failure = error.message
  await writeFile(path.join(folder, 'FAILED.json'), JSON.stringify(report, null, 2) + '\n')
  throw error
} finally {
  await browser.close()
  await new Promise((resolve) => server.close(resolve))
}
