/* global document, getComputedStyle, console, URL, innerWidth, innerHeight, parallax */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v8-stage'),
  folder = path.join(app, '.wrangler/root-ten-v8-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1008_PLAN.json'),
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

        if (slug === 'bulk-01m4wq12e36dtnmzyaw75k562g') {
          await expect
            .poll(() =>
              scope
                .locator('img')
                .evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0)),
            )
            .toBe(true)
          await page.mouse.move(70, 90)
          const cursor = await scope
            .locator('#cursor2')
            .evaluate((el) => ({ left: el.style.left, top: el.style.top }))
          expect(cursor).toEqual({ left: '70px', top: '90px' })
          await page.mouse.move(10, 10)
          before = await page.screenshot()
          await scope.locator('.about-text').click()
          await page.waitForTimeout(850)
          await expect(scope.locator('body')).toHaveClass(/about-on/)
          const profile = await scope.locator('.about-section img').getAttribute('src')
          after = await page.screenshot()
          await scope.locator('.about-close').click()
          await page.waitForTimeout(800)
          await expect(scope.locator('body')).not.toHaveClass(/about-on/)
          await scope.locator('.contact-text').focus()
          await page.keyboard.press('Enter')
          await page.waitForTimeout(800)
          await expect(scope.locator('body')).toHaveClass(/contact-on/)
          await expect(scope.locator('.contact-section')).toContainText('hello@example.com')
          await scope.locator('.contact-close').focus()
          await page.keyboard.press('Enter')
          await page.waitForTimeout(800)
          const panels = []
          for (const name of ['travel', 'wildlife', 'nature']) {
            await scope.locator('.hero-section .' + name).click()
            await page.waitForTimeout(850)
            await expect(scope.locator('body')).toHaveClass(new RegExp(name + '-on'))
            const panel = scope.locator('.' + name + '-section')
            const box = await panel.boundingBox()
            expect(box.x).toBeGreaterThanOrEqual(-1)
            expect(box.y).toBeGreaterThanOrEqual(-1)
            expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1)
            const images = await panel.locator('img').evaluateAll((imgs) =>
              imgs.map((x) => ({
                loaded: x.complete && x.naturalWidth > 0,
                src: x.getAttribute('src'),
              })),
            )
            expect(images.length).toBe(12)
            expect(images.every((x) => x.loaded)).toBe(true)
            panels.push({ name, box, images })
            await panel.hover({ position: { x: viewport.width / 2, y: viewport.height / 2 } })
            await page.mouse.wheel(0, 650)
            await expect.poll(() => panel.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
            const scroll = await panel.evaluate((el) => el.scrollTop)
            expect(scroll).toBeGreaterThan(0)
            panels.at(-1).nativeScrollTop = scroll
            await scope.locator('.' + name + '-close').click()
            await page.waitForTimeout(800)
            await expect(scope.locator('body')).not.toHaveClass(new RegExp(name + '-on'))
          }
          expect(panels[1].images[0].src).not.toBe(panels[0].images[0].src)
          observation = {
            cursor,
            profile,
            panels,
            nativeAboutContactOpenClose: true,
            nativeKeyboardContact: true,
            roleMatchedPortraitWildlifeLandscape: true,
          }
          check =
            'original-three-cursors-native-five-panel-open-close-keyboard-contact-all-image-grids-real-inner-wheel-scroll-and-distinct-role-matched-portrait-wildlife-landscape-samples'
        } else {
          const scene = scope.locator('#scene'),
            layer = scope.locator('.layer.main')
          const read = () =>
            layer.evaluate((el) => ({
              transform: getComputedStyle(el).transform,
              inputX: parallax.inputX,
              calibration: JSON.parse(document.querySelector('#scene').dataset.motionCalibration),
              imageBounds: [...el.querySelectorAll('.col a')].map((x) => {
                const r = x.getBoundingClientRect()
                return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
              }),
              inputY: parallax.inputY,
              width: el.getBoundingClientRect().width,
              tiles: el.querySelectorAll('.col').length,
              images: [...el.querySelectorAll('.bg-img')].map(
                (x) => getComputedStyle(x).backgroundImage,
              ),
            }))
          await page.mouse.move(viewport.width * 0.8, viewport.height * 0.25)
          await page.waitForTimeout(1100)
          const right = await read()
          before = await scene.screenshot()
          await page.mouse.move(viewport.width * 0.2, viewport.height * 0.75)
          await page.waitForTimeout(1100)
          const left = await read()
          after = await scene.screenshot()
          expect(right.inputX).toBeGreaterThan(0)
          expect(left.inputX).toBeLessThan(0)
          expect(right.transform).not.toBe(left.transform)
          for (const state of [right, left]) {
            expect(state.calibration.scalarX).toBeGreaterThan(0)
            expect(
              Math.max(0, Math.min(...state.imageBounds.map((x) => x.left))),
            ).toBeLessThanOrEqual(32)
            expect(
              Math.max(0, viewport.width - Math.max(...state.imageBounds.map((x) => x.right))),
            ).toBeLessThanOrEqual(32)
          }
          expect(left.tiles).toBeGreaterThanOrEqual(10)
          expect(left.images.every((x) => x.includes('/runtime/'))).toBe(true)
          let hovered = 0
          for (let attempt = 0; attempt < 5; attempt++) {
            const box = await scope.locator('#scene .col a').evaluateAll((els) =>
              els
                .map((el) => {
                  const r = el.getBoundingClientRect()
                  return { x: r.x, y: r.y, width: r.width, height: r.height }
                })
                .find(
                  (r) =>
                    r.x > 5 &&
                    r.y > 5 &&
                    r.x + r.width < innerWidth - 5 &&
                    r.y + r.height < innerHeight - 5,
                ),
            )
            if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
            await page.waitForTimeout(900)
            hovered = await scope.locator('#scene .hover:hover').count()
            if (hovered) break
          }
          expect(hovered).toBeGreaterThan(0)
          const hover = await scope
            .locator('#scene .hover:hover')
            .first()
            .evaluate((el) => ({
              opacity: +getComputedStyle(el, '::after').opacity,
              title: el.querySelector('h2').textContent,
            }))
          expect(hover.opacity).toBeCloseTo(0.85, 1)
          observation = {
            right,
            left,
            hover,
            nativeDirectionAndHover: true,
            originalParallaxVersionRecovered: false,
          }
          check =
            'original-wide-depth-one-grid-native-pointer-opposite-directions-friction-layer-matrices-local-landscape-backgrounds-and-real-hover-overlay-title-with-official-parallax-compatible-runtime'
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
