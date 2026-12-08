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
  stage = path.join(app, '.wrangler/root-ten-v5-stage'),
  folder = path.join(app, '.wrangler/root-ten-v5-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1005_PLAN.json'),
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

        if (slug === 'bulk-01m7a55h2x3jbx3ssx18dxnsa1') {
          await page.waitForTimeout(4500)
          const icon = scope.locator('.icon')
          await expect(scope.locator('.eq__bar')).toHaveCount(22)
          const read = () =>
            icon.evaluate((el) => ({
              visibility: getComputedStyle(el).visibility,
              heights: [...el.querySelectorAll('.eq__bar')].map((n) => parseFloat(n.style.height)),
              opacities: [...el.querySelectorAll('.eq__bar')].map(
                (n) => +getComputedStyle(n).opacity,
              ),
              ballCount: el.querySelectorAll('.prog__ball').length,
              repeating: gsap.globalTimeline.getChildren().filter((t) => t.repeat() === -1).length,
            }))
          const initial = await read()
          before = await icon.screenshot()
          await page.waitForTimeout(1000)
          const moved = await read()
          after = await icon.screenshot()
          expect(moved.visibility).toBe('visible')
          expect(moved.ballCount).toBe(2)
          expect(moved.repeating).toBe(22)
          expect(moved.heights.every((n) => n >= 4.8 && n <= 100)).toBe(true)
          expect(moved.heights.some((n, i) => Math.abs(n - initial.heights[i]) > 1)).toBe(true)
          expect(moved.opacities.every((n) => n === 1)).toBe(true)
          observation = { initial, moved, nativeRealTime: true, microphoneRequested: false }
          check =
            'original-twenty-two-equalizer-bars-random-heights-stagger-elastic-intro-two-progress-balls-native-time-wave-motion-with-official-gsap-core'
        } else if (slug === 'bulk-01m36endg54hxvx3e589bv2sz9') {
          const slider = scope.locator('.slider'),
            pagers = scope.locator('.slider__pagers li')
          await expect(pagers).toHaveCount(5)
          await expect
            .poll(() =>
              scope
                .locator('.slider__images-image')
                .evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0)),
            )
            .toBe(true)
          await expect(scope.locator('.slider__images')).toHaveClass(/loaded/)
          const active = () =>
            pagers.evaluateAll((els) => els.findIndex((x) => x.classList.contains('active')))
          await expect.poll(active).toBe(0)
          before = await slider.screenshot()
          await expect.poll(active, { timeout: 6500 }).toBe(1)
          await scope.locator('.slider__control--next').click()
          await expect.poll(active).toBe(2)
          await scope.locator('.slider__control--prev').click()
          await expect.poll(active).toBe(1)
          await pagers.nth(4).click()
          await expect.poll(active).toBe(4)
          await scope.locator('.slider__control--next').click()
          await expect.poll(active).toBe(0)
          await scope.locator('.slider__control--prev').click()
          await expect.poll(active).toBe(4)
          await page.waitForTimeout(600)
          after = await slider.screenshot()
          await page.waitForTimeout(1000)
          expect(await active()).toBe(4)
          await expect.poll(active, { timeout: 5500 }).toBe(0)
          const dimensions = await slider.evaluate((el) => ({
            sliderWidth: el.getBoundingClientRect().width,
            listHeight: el.querySelector('.slider__images').getBoundingClientRect().height,
            visibleHeight: [...el.querySelectorAll('.slider__images-item')]
              .find((x) => getComputedStyle(x).display !== 'none')
              .getBoundingClientRect().height,
          }))
          expect(dimensions.listHeight).toBeGreaterThan(50)
          expect(Math.abs(dimensions.listHeight - dimensions.visibleHeight)).toBeLessThan(3)
          observation = {
            autoplayMilliseconds: 5000,
            nextPrevPagerAndBothWraps: true,
            timerRestartStayedAtFourThenAutoWrapped: true,
            dimensions,
          }
          check =
            'original-five-image-native-five-second-autoplay-fade-next-prev-pager-both-wraps-input-timer-reset-and-image-height-with-local-landscapes'
        } else {
          const deck = scope.locator('#slider-wrapp'),
            slider = scope.locator('#slider'),
            cards = scope.locator('#slider>.slide')
          await expect(cards).toHaveCount(10)
          await expect
            .poll(() =>
              scope
                .locator('#slider img')
                .evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0)),
            )
            .toBe(true)
          const order = () =>
            cards.evaluateAll((els) => els.map((el) => el.querySelector('img').getAttribute('src')))
          await scope.locator('.keyboard p').click()
          const initial = await order()
          before = await deck.screenshot()
          await page.keyboard.press('ArrowRight')
          await page.waitForTimeout(650)
          const next = await order()
          expect(next).toEqual([initial.at(-1), ...initial.slice(0, -1)])
          after = await deck.screenshot()
          await page.keyboard.press('ArrowLeft')
          await page.waitForTimeout(650)
          expect(await order()).toEqual(initial)
          await page.keyboard.down('Control')
          await expect(slider).not.toHaveClass(/_3D/)
          await page.keyboard.press('ArrowRight')
          await page.waitForTimeout(650)
          const flat = await order()
          expect(flat).toEqual(next)
          await page.keyboard.up('Control')
          await expect(slider).toHaveClass(/_3D/)
          await scope.locator('.key.ctrl').click()
          await expect(slider).not.toHaveClass(/_3D/)
          await scope.locator('.key.ctrl').click()
          await expect(slider).toHaveClass(/_3D/)
          await scope.locator('.key.left').click()
          await page.waitForTimeout(650)
          expect(await order()).toEqual(initial)
          const matrices = await cards.evaluateAll((els) =>
            els.slice(-4).map((el) => getComputedStyle(el).transform),
          )
          expect(matrices.every((x) => x.startsWith('matrix3d('))).toBe(true)
          observation = {
            initial,
            next,
            flat,
            returned: await order(),
            matrices,
            physicalKeyboardAndScreenButtons: true,
          }
          check =
            'original-ten-node-css-perspective-stack-native-arrow-keys-dom-order-movement-return-control-flat-keyup-three-d-and-screen-control-buttons-with-local-landscapes'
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
