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
  stage = path.join(app, '.wrangler/root-ten-v1-stage'),
  folder = path.join(app, '.wrangler/root-ten-v1-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1001_PLAN.json'),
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
        const timeline = slug === 'bulk-01m7a6s45f3ns7qff0cmv1jaxb'
        if (timeline) {
          const panel = scope.locator('.item')
          const initial = await panel.evaluate((el) => ({
            scroll: el.scrollTop,
            client: el.clientHeight,
            total: el.scrollHeight,
            top: el.getBoundingClientRect().top,
            header: document.querySelector('.header').getBoundingClientRect().top,
            first: document.querySelector('.year li').getBoundingClientRect().top,
          }))
          await expect(scope.locator('.usd')).toHaveText('오프라인 샘플')
          before = await panel.screenshot()
          await panel.hover()
          await page.mouse.wheel(0, 650)
          await expect.poll(() => panel.evaluate((el) => el.scrollTop)).toBeGreaterThan(200)
          await page.waitForTimeout(150)
          const moved = await panel.evaluate((el) => ({
            scroll: el.scrollTop,
            header: document.querySelector('.header').getBoundingClientRect().top,
            first: document.querySelector('.year li').getBoundingClientRect().top,
            sticky: [...document.querySelectorAll('.year h3')].map((x) => ({
              text: x.textContent,
              position: getComputedStyle(x).position,
              y: x.getBoundingClientRect().top,
            })),
          }))
          expect(moved.header).toBeCloseTo(initial.header, 1)
          expect(moved.first).toBeLessThan(initial.first - 100)
          expect(moved.sticky.every((x) => x.position === 'sticky')).toBe(true)
          expect(moved.sticky.some((x) => Math.abs(x.y - (initial.top + 80)) < 2)).toBe(true)
          after = await panel.screenshot()
          await page.mouse.wheel(0, -1000)
          await expect.poll(() => panel.evaluate((el) => el.scrollTop)).toBe(0)
          observation = { initial, moved, returnedScrollTop: 0, liveFinancialRequest: false }
          check =
            'original-fixed-header-sticky-years-native-inner-wheel-scroll-content-moves-header-fixed-and-return-with-offline-price-label'
        } else {
          await expect
            .poll(() =>
              scope
                .locator('img')
                .evaluateAll((imgs) => imgs.every((img) => img.complete && img.naturalWidth > 0)),
            )
            .toBe(true)
          const card = scope.locator('.section-col').first()
          await card.scrollIntoViewIfNeeded()
          await page.mouse.move(0, 0)
          await page.waitForTimeout(300)
          before = await card.screenshot()
          const initial = await card.locator('img').evaluate((el) => getComputedStyle(el).transform)
          await card.hover({ position: { x: 35, y: 35 } })
          await page.waitForTimeout(400)
          const active = await scope.locator('.section-row').evaluate((el) => ({
            opacities: [...el.querySelectorAll('.section-col')].map(
              (n) => +getComputedStyle(n).opacity,
            ),
            transform: getComputedStyle(el.querySelector('.section-col img')).transform,
            titleOpacity: +getComputedStyle(el.querySelector('.hover-text h2')).opacity,
            images: [...document.images].map((x) => ({
              loaded: x.complete && x.naturalWidth > 0,
              src: x.src,
            })),
          }))
          expect(active.opacities[0]).toBe(1)
          expect(active.opacities.slice(1).every((x) => Math.abs(x - 0.1) < 0.01)).toBe(true)
          expect(active.titleOpacity).toBe(1)
          expect(active.transform).not.toBe(initial)
          after = await card.screenshot()
          await page.mouse.move(0, 0)
          await page.waitForTimeout(400)
          const returned = await card
            .locator('img')
            .evaluate((el) => getComputedStyle(el).transform)
          expect(returned).toBe(initial)
          observation = { initial, active, returned }
          check =
            'original-six-card-native-css-hover-scale-rotate-other-card-opacity-and-central-title-then-native-leave-restores-with-role-matched-samples'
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
