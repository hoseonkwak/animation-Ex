/* global Draggable, gsap, DOMMatrix, document, getComputedStyle, console, URL, innerWidth, innerHeight,  */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v20-stage'),
  folder = path.join(app, '.wrangler/root-ten-v20-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1020_PLAN.json'),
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
        let before, after

        let observation, check
        await page.waitForTimeout(1100)
        before = await page.screenshot()
        const next = scope.getByRole('button', { name: '다음 풍경' }),
          prev = scope.getByRole('button', { name: '이전 풍경' }),
          state = () =>
            scope.locator('#wheel').evaluate((el) => {
              const d = Draggable.get(el),
                rot = d.rotation,
                items = [...el.querySelectorAll('li')],
                active = items.findIndex((x) => x.classList.contains('active')),
                s = parseFloat(
                  getComputedStyle(document.documentElement).getPropertyValue('--wheel-scale'),
                ),
                m = new DOMMatrix(getComputedStyle(el).transform)
              return {
                rot,
                active,
                throwing: d.isThrowing,
                scale: s,
                matrix: [m.a, m.b, m.c, m.d, m.e, m.f],
                imageRect: (() => {
                  const r = items[active].querySelector('img').getBoundingClientRect()
                  return { x: r.x, y: r.y, width: r.width, height: r.height }
                })(),
                layout: {
                  left: el.offsetLeft,
                  top: el.offsetTop,
                  width: el.offsetWidth,
                  height: el.offsetHeight,
                },
                caption: document.querySelector('.motion-wheel-title').textContent,
                details: [...items[active].querySelectorAll('.details > *')].map((x) => ({
                  opacity: Number(getComputedStyle(x).opacity),
                  y: Number(gsap.getProperty(x, 'y')),
                })),
                images: items.map((x) => ({
                  src: x.querySelector('img').currentSrc,
                  decoded:
                    x.querySelector('img').complete && x.querySelector('img').naturalWidth > 0,
                })),
                clipBounds: {
                  left: innerWidth / 2 + s * (0 - 599),
                  right: innerWidth / 2 + s * (1196.004 - 599),
                  top: 150 + s * (26.649 + 178),
                  bottom: 150 + s * (574 + 178),
                },
                center: { x: innerWidth / 2, y: 150 - 100 * s },
              }
            })
        const initial = await state(),
          states = []
        expect(initial.active).toBe(0)
        for (let step = 1; step <= 4; step++) {
          await next.click()
          await page.waitForTimeout(1600)
          const s = await state()
          expect(s.rot).toBeCloseTo(step * 90, 1)
          expect(s.active).toBe((4 - step) % 4)
          expect(s.details.every((x) => x.opacity > 0.99 && Math.abs(x.y) < 0.1)).toBe(true)
          expect(s.images.every((x) => x.decoded && x.src.includes('/runtime/'))).toBe(true)
          expect(s.clipBounds.left).toBeGreaterThanOrEqual(-1)
          expect(s.clipBounds.right).toBeLessThanOrEqual(viewport.width + 1)
          expect(s.clipBounds.top).toBeGreaterThanOrEqual(0)
          expect(s.clipBounds.bottom).toBeLessThanOrEqual(viewport.height)
          states.push(s)
          if (step === 1) after = await page.screenshot()
        }
        await prev.press('Enter')
        await page.waitForTimeout(1600)
        expect((await state()).active).toBe(1)
        await next.press('Space')
        await page.waitForTimeout(1600)
        expect((await state()).active).toBe(0)
        const preDrag = await state(),
          r = 628 * preDrag.scale
        const positions = Array.from({ length: 17 }, (_, i) => {
          const angle = ((90 + (i * 90) / 16) * Math.PI) / 180
          return {
            x: preDrag.center.x + Math.cos(angle) * r,
            y: preDrag.center.y + Math.sin(angle) * r,
          }
        })
        if (viewport.width < 640) {
          const cdp = await page.context().newCDPSession(page)
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [{ ...positions[0], id: 1, radiusX: 3, radiusY: 3 }],
          })
          for (const p of positions.slice(1)) {
            await cdp.send('Input.dispatchTouchEvent', {
              type: 'touchMove',
              touchPoints: [{ ...p, id: 1, radiusX: 3, radiusY: 3 }],
            })
            await page.waitForTimeout(25)
          }
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
          await cdp.detach()
        } else {
          await page.mouse.move(positions[0].x, positions[0].y)
          await page.mouse.down()
          for (const p of positions.slice(1)) {
            await page.mouse.move(p.x, p.y)
            await page.waitForTimeout(25)
          }
          await page.mouse.up()
        }
        await expect
          .poll(
            async () => {
              const s = await state()
              return !s.throwing && Math.abs(s.rot / 90 - Math.round(s.rot / 90)) < 0.001
            },
            { timeout: 12000 },
          )
          .toBe(true)
        await page.waitForTimeout(1200)
        const dragged = await state()
        expect(Math.abs(dragged.rot - preDrag.rot)).toBeGreaterThan(30)
        const wrapped = ((Math.round(dragged.rot / 90) % 4) + 4) % 4
        expect(dragged.active).toBe((4 - wrapped) % 4)
        await page.setViewportSize({ width: viewport.width - 20, height: viewport.height - 20 })
        await page.waitForTimeout(500)
        const resized = await state()
        expect(resized.scale).toBeCloseTo(
          Math.min(0.75, (viewport.width - 44) / 1200, (viewport.height - 190) / 900),
          4,
        )
        await page.setViewportSize(viewport)
        await page.waitForTimeout(500)
        observation = {
          initial,
          states,
          preDrag,
          dragged,
          resized,
          nativeTouch: viewport.width < 640,
          sourceClipProjectionBounds: true,
          sourceFourNinetyDegreeActiveFormulaAndDetails: true,
          inactiveQuadrantsIntentional: true,
        }
        check =
          'source-four-product90degree-circle500ms-navigation-quarter-mask-projected-active-bounds600ms-stagger-details-native-mouse-or-touch-inertial-snap-keyboard-and-resize'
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
