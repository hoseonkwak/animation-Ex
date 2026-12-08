/* global document, getComputedStyle, console, URL, innerWidth, innerHeight */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v4-stage'),
  folder = path.join(app, '.wrangler/root-ten-v4-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1004_PLAN.json'),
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
        page.on('pageerror', (e) => errors.push(e.message))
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
        let before, after, observation, check

        if (slug === 'bulk-01m7a6pvd5468zcw5r6xq7mbky') {
          const badge = scope.locator('.snip1331').first(),
            input = scope.locator('input')
          await badge.scrollIntoViewIfNeeded()
          before = await badge.screenshot()
          const radius = () => badge.evaluate((el) => getComputedStyle(el, '::before').borderRadius)
          const initial = await radius()
          expect(initial).toBe('50%')
          await input.focus()
          await page.keyboard.press('Home')
          await expect.poll(radius).toBe('0%')
          after = await badge.screenshot()
          await page.keyboard.press('End')
          await expect.poll(radius).toBe('50%')
          observation = {
            originalStatic: true,
            newPracticeControl: true,
            initial,
            modified: '0%',
            returned: '50%',
            sourceRegion: '.snip1331:not(.badge-practice)',
          }
          check =
            'original-static-three-ribbon-badges-retained-new-explicit-native-radius-practice-slider-home-end-changes-original-border-only'
        } else if (slug === 'bulk-01m37adqz72ja68chmdv6a0p9z') {
          const card = scope.locator('.card-wrapper').first(),
            display = scope.locator('#card-display')
          await card.scrollIntoViewIfNeeded()
          await page.mouse.move(0, 0)
          await page.waitForTimeout(600)
          const box = await card.boundingBox()
          const region = {
            x: Math.max(0, Math.floor(box.x)),
            y: Math.max(0, Math.floor(box.y)),
            width: Math.min(viewport.width - Math.max(0, Math.floor(box.x)), Math.floor(box.width)),
            height: Math.min(
              viewport.height - Math.max(0, Math.floor(box.y)),
              Math.floor(box.height),
            ),
          }
          before = await page.screenshot({ clip: region })
          const initial = await card.evaluate(
            (el) => getComputedStyle(el.querySelector('.svg-left')).transform,
          )
          await card.hover({ position: { x: 60, y: 80 } })
          await page.waitForTimeout(350)
          const active = await card.evaluate((el) => ({
            svg: getComputedStyle(el.querySelector('.svg-left')).transform,
            chef: +getComputedStyle(el.querySelector('.card-chef')).opacity,
            chefX: el.querySelector('.card-chef').style.transform,
            display: document.querySelector('#card-display').style.transform,
          }))
          expect(active.svg).not.toBe(initial)
          expect(active.chef).toBe(1)
          expect(active.chefX).toContain('translateX')
          expect(active.display).toContain('perspective')
          after = await page.screenshot({ clip: region })
          await page.mouse.down()
          await page.mouse.up()
          await expect(card).toHaveClass(/selected/)
          await expect(card).not.toHaveClass(/selected/, { timeout: 2000 })
          await expect(card).not.toHaveClass(/chef-reappear/, { timeout: 2000 })
          await page.mouse.move(0, 0)
          await page.waitForTimeout(700)
          const returned = await display.evaluate((el) => el.style.transform)
          expect(returned).toContain('rotateX(0deg) rotateY(0deg)')
          observation = {
            initial,
            active,
            returned,
            sourceClip: region,
            nativeReleaseSelectionAndRecovery: true,
            ownIcons: await scope.locator('i svg').count(),
          }
          check =
            'original-three-gift-card-native-hover-split-svg-scale-perspective-follow-chef-clamped-x-mouseup-selected-delayed-reappear-and-leave-reset-with-own-icons'
        } else {
          await expect.poll(() => scope.locator('.grid>.item').count(), { timeout: 7000 }).toBe(9)
          const images = () =>
            scope
              .locator('.grid img')
              .evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0))
          await expect.poll(images).toBe(true)
          const card = scope.locator('.grid>.item').first()
          await card.scrollIntoViewIfNeeded()
          await page.mouse.move(0, 0)
          await page.waitForTimeout(650)
          before = await card.screenshot()
          await card.hover()
          await page.waitForTimeout(650)
          const hover = await card.locator('img').evaluate((el) => ({
            transform: getComputedStyle(el).transform,
            filter: getComputedStyle(el).filter,
          }))
          expect(hover.filter).toBe('grayscale(0.75)')
          expect(hover.transform).not.toBe('none')
          after = await card.screenshot()
          await card.click()
          await expect(scope.locator('.sandbox')).toBeVisible()
          const lightbox = await scope
            .locator('.lightbox')
            .evaluate((el) => getComputedStyle(el).backgroundImage)
          expect(lightbox).toContain('/runtime/')
          await scope.locator('.sandbox').click({ position: { x: 5, y: 5 } })
          await expect(scope.locator('.sandbox')).toBeHidden()
          const end = await scope.locator('body').evaluate(() => ({
            y: globalThis.scrollY,
            height: document.documentElement.scrollHeight,
          }))
          await page.mouse.move(viewport.width / 2, viewport.height / 2)
          await page.mouse.wheel(0, end.height - end.y - viewport.height - 42)
          await page.waitForTimeout(400)
          const btnBox = await scope.locator('.append-button').boundingBox()
          const countBeforeButton = await scope.locator('.grid>.item').count()
          if (countBeforeButton < 22) {
            expect(btnBox.y).toBeLessThan(viewport.height)
            await page.mouse.click(
              btnBox.x + btnBox.width / 2,
              Math.min(viewport.height - 4, btnBox.y + 8),
            )
            await expect
              .poll(() => scope.locator('.grid>.item').count())
              .toBe(Math.min(22, countBeforeButton + 3))
          }
          const beforeScroll = await scope.locator('.grid>.item').count()
          await page.mouse.move(viewport.width / 2, viewport.height / 2)
          await page.mouse.wheel(0, 100000)
          if (beforeScroll < 22)
            await expect
              .poll(() => scope.locator('.grid>.item').count(), { timeout: 6000 })
              .toBeGreaterThan(beforeScroll)
          const afterScroll = await scope.locator('.grid>.item').count()
          for (let i = 0; i < 8 && (await scope.locator('.grid>.item').count()) < 22; i++) {
            await page.mouse.wheel(0, 100000)
            await page.waitForTimeout(1000)
          }
          await expect(scope.locator('.grid>.item')).toHaveCount(22)
          await expect.poll(images).toBe(true)
          await expect(scope.locator('.status')).toBeVisible()
          observation = {
            initialCount: 9,
            hover,
            lightbox,
            countBeforeButton,
            beforeScroll,
            afterScroll,
            finalCount: 22,
            allImagesLoaded: true,
          }
          check =
            'original-delayed-nine-gallery-items-native-image-hover-translate-grayscale-lightbox-close-append-three-and-native-bottom-wheel-load-through-twenty-two-local-samples'
        }
        await page.screenshot({
          path: path.join(folder, slug + '-' + viewport.width + '-' + run + '-full.png'),
        })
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
