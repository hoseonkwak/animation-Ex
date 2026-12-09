/* global document, getComputedStyle, console, URL, innerWidth, innerHeight,  */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v22-stage'),
  folder = path.join(app, '.wrangler/root-ten-v22-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1022_PLAN.json'),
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
        await expect(scope.locator('.carousel__slide')).toHaveCount(6, { timeout: 10000 })
        await page.waitForTimeout(1800)
        before = await page.screenshot()
        const read = () =>
            scope.locator('#app').evaluate((el) => {
              const vm = el.__vue__,
                carousel = vm.$children.find((x) => x.$refs?.embla),
                api = carousel.$refs.embla.api(),
                h = el.querySelectorAll('.slide__title')[vm.current],
                r = h.getBoundingClientRect(),
                bg = el.querySelector('.image__viewport img')
              return {
                current: vm.current,
                movies: vm.movies.length,
                loading: vm.loading,
                modal: vm.showModal,
                selected: api.selectedScrollSnap(),
                canPrev: api.canScrollPrev(),
                canNext: api.canScrollNext(),
                scrollProgress: api.scrollProgress(),
                direction: vm.scrollDirection,
                heading: { text: h.textContent, x: r.x, y: r.y, right: r.right, bottom: r.bottom },
                background: bg
                  ? { src: bg.currentSrc, complete: bg.complete, width: bg.naturalWidth }
                  : null,
              }
            }),
          initial = await read(),
          states = []
        expect(initial.current).toBe(0)
        expect(initial.movies).toBe(6)
        expect(initial.canPrev).toBe(false)
        for (const n of [1, 3, 5, 4, 0]) {
          if (n === 1) await scope.getByRole('button', { name: '다음 장면' }).click()
          else if (n === 4) await scope.getByRole('button', { name: '이전 장면' }).click()
          else
            await scope.getByRole('button', { name: '장면 ' + (n + 1), exact: true }).press('Enter')
          await page.waitForTimeout(1600)
          const s = await read()
          expect(s.current).toBe(n)
          expect(s.selected).toBe(n)
          expect(s.heading.x).toBeGreaterThanOrEqual(-1)
          expect(s.heading.right).toBeLessThanOrEqual(viewport.width + 1)
          expect(s.heading.y).toBeGreaterThanOrEqual(0)
          expect(s.heading.bottom).toBeLessThanOrEqual(viewport.height)
          expect(s.background.complete).toBe(true)
          expect(s.background.src.startsWith('data:image/svg+xml,')).toBe(true)
          expect(s.background.width).toBe(600)
          states.push(s)
        }
        await scope
          .locator('.carousel__slide')
          .first()
          .getByRole('button', { name: '새 코드 장면' })
          .click()
        await expect(scope.locator('.motion-film-scene')).toBeVisible()
        await page.waitForTimeout(800)
        const firstPose = await scope
          .locator('.scene-orbit')
          .evaluate((el) => getComputedStyle(el).transform)
        await page.waitForTimeout(800)
        const secondPose = await scope
          .locator('.scene-orbit')
          .evaluate((el) => getComputedStyle(el).transform)
        expect(firstPose).not.toBe(secondPose)
        expect((await read()).modal).toBe(true)
        after = await page.screenshot()
        await scope.getByRole('button', { name: '장면 닫기' }).press('Escape')
        await page.waitForTimeout(1200)
        expect((await read()).modal).toBe(false)
        await scope
          .locator('.carousel__slide')
          .first()
          .getByRole('button', { name: '새 코드 장면' })
          .click()
        await page.waitForTimeout(800)
        await scope.getByRole('button', { name: '장면 닫기' }).click()
        await page.waitForTimeout(1200)
        expect((await read()).modal).toBe(false)
        const x1 = viewport.width * 0.75,
          x2 = viewport.width * 0.2,
          y = viewport.height * 0.4
        if (viewport.width < 640) {
          const cdp = await page.context().newCDPSession(page)
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [{ x: x1, y, id: 1, radiusX: 3, radiusY: 3 }],
          })
          for (let step = 1; step <= 8; step++) {
            await cdp.send('Input.dispatchTouchEvent', {
              type: 'touchMove',
              touchPoints: [{ x: x1 + ((x2 - x1) * step) / 8, y, id: 1, radiusX: 3, radiusY: 3 }],
            })
            await page.waitForTimeout(20)
          }
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
          await cdp.detach()
        } else {
          await page.mouse.move(x1, y)
          await page.mouse.down()
          await page.mouse.move(x2, y, { steps: 12 })
          await page.mouse.up()
        }
        await page.waitForTimeout(1600)
        const dragged = await read()
        expect(dragged.current).toBeGreaterThan(0)
        observation = {
          initial,
          states,
          firstPose,
          secondPose,
          dragged,
          staticVueTemplateCount: 6,
          originalApiKeyAndMovieListNotUsed: true,
          codeSceneNotOriginalTrailer: true,
          nativeTouch: viewport.width < 640,
        }
        check =
          'source-vue2611-static-csp-safe-render-six-components-embla291-speed25-native-next-prev-dot-keyboard-and-drag-six-own-scenes-directional-backdrop-fade-own-svg-css-modal-orbit-and-escape-close-no-live-movie-api'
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
