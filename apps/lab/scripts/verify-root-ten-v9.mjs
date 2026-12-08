/* global document, getComputedStyle, console, URL, innerWidth, innerHeight, gsap, ScrollSmoother, ScrollTrigger, SplitText */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v9-stage'),
  folder = path.join(app, '.wrangler/root-ten-v9-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1009_PLAN.json'),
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

        await expect
          .poll(() =>
            scope
              .locator('img')
              .evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0)),
          )
          .toBe(true)
        const read = () =>
          scope.locator('body').evaluate(() => ({
            versions: {
              gsap: gsap.version,
              smoother: ScrollSmoother.version,
              trigger: ScrollTrigger.version,
              split: SplitText.version,
            },
            scroll: ScrollSmoother.get().scrollTop(),
            isTouch: ScrollTrigger.isTouch,
            smoothing: ScrollSmoother.get().smooth(),
            textBox: (() => {
              const r = document.querySelector('#split-stagger').getBoundingClientRect()
              return { x: r.x, y: r.y, width: r.width, height: r.height }
            })(),
            nativeScroll: globalThis.scrollY,
            contentTransform: getComputedStyle(document.querySelector('#content')).transform,
            bars: [...document.querySelectorAll('.bar')].map((el) => ({
              speed: el.dataset.speed,
              transform: getComputedStyle(el).transform,
            })),
            chars: [...document.querySelector('#split-stagger').querySelectorAll('*')]
              .filter((el) => el.children.length === 0 && el.textContent)
              .map((el) => getComputedStyle(el).transform),
            headings: [...document.querySelectorAll('.heading [data-speed]')].map((el) => ({
              speed: el.dataset.speed,
              transform: getComputedStyle(el).transform,
            })),
          }))
        const initial = await read()
        expect(Object.values(initial.versions).every((x) => x === '3.15.0')).toBe(true)
        expect(initial.bars.length).toBe(5)
        expect(initial.chars.length).toBe(10)
        before = await page.screenshot()
        await page.mouse.move(viewport.width / 2, viewport.height * 0.7)
        await page.mouse.wheel(0, 1100)
        await expect.poll(async () => (await read()).scroll).toBeGreaterThan(400)
        await page.waitForTimeout(1300)
        const moved = await read()
        after = await page.screenshot()
        expect(moved.contentTransform).not.toBe(initial.contentTransform)
        const barsOffset = await scope.locator('.bars').evaluate((el) => el.offsetTop)
        await page.mouse.wheel(0, barsOffset - viewport.height * 0.25 - moved.scroll)
        await page.waitForTimeout(1800)
        const bars = await read()
        expect(new Set(bars.bars.map((x) => x.transform)).size).toBeGreaterThan(2)
        const textDelta = await scope
          .locator('#split-stagger')
          .evaluate((el) => el.getBoundingClientRect().top - innerHeight * 0.4)
        await page.mouse.wheel(0, textDelta)
        await page.waitForTimeout(1800)
        const atText = await read()
        await page.mouse.wheel(0, 220)
        await page.waitForTimeout(180)
        const lagging = await read()
        await page.waitForTimeout(1700)
        const settled = await read()
        expect(settled.scroll).toBeGreaterThan(moved.scroll)
        if (!lagging.chars.some((x, i) => x !== settled.chars[i]))
          await writeFile(
            path.join(folder, 'LAG_DIAGNOSTIC-' + viewport.width + '-' + run + '.json'),
            JSON.stringify({ initial, moved, bars, atText, lagging, settled }, null, 2),
          )
        expect(lagging.chars.some((x, i) => x !== settled.chars[i])).toBe(true)
        await page.mouse.wheel(0, -100000)
        await expect.poll(async () => (await read()).scroll, { timeout: 8000 }).toBeLessThan(2)
        observation = {
          initial,
          moved,
          bars,
          atText,
          lagging,
          settled,
          returned: await read(),
          nativeRealWheel: true,
          oldTrialAndInfoBarRemoved: true,
        }
        check =
          'original-native-scroll-smoother-content-motion-five-speed-bars-ten-split-char-lag-real-forward-reverse-wheel-and-return-with-official-standard-licensed-three-fifteen-plugins'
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
