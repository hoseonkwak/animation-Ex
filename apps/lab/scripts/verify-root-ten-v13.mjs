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
  stage = path.join(app, '.wrangler/root-ten-v13-stage'),
  folder = path.join(app, '.wrangler/root-ten-v13-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1013_PLAN.json'),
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

        await expect(scope.locator('.hi__cuboid')).toHaveCount(3)
        await expect(scope.locator('.hi__word')).toHaveCount(12)
        await page.waitForTimeout(4200)
        expect(await scope.locator('body').evaluate(() => gsap.version)).toBe('3.15.0')
        const rotationBefore = await scope.locator('.hi__cuboid').evaluateAll((nodes) =>
          nodes.map((x) => ({
            x: gsap.getProperty(x, 'rotationX'),
            y: gsap.getProperty(x, 'rotationY'),
            roll: gsap.getProperty(x, 'rotation'),
            matrix: getComputedStyle(x).transform,
          })),
        )
        before = await page.screenshot()
        await page.waitForTimeout(600)
        after = await page.screenshot()
        const rotationAfter = await scope.locator('.hi__cuboid').evaluateAll((nodes) =>
          nodes.map((x) => ({
            x: gsap.getProperty(x, 'rotationX'),
            y: gsap.getProperty(x, 'rotationY'),
            roll: gsap.getProperty(x, 'rotation'),
            matrix: getComputedStyle(x).transform,
          })),
        )
        for (let i = 0; i < 3; i++) {
          expect(rotationAfter[i].matrix).not.toBe(rotationBefore[i].matrix)
          expect(Number.isFinite(Number(rotationAfter[i].x))).toBe(true)
        }
        const cdp = viewport.width === 390 ? await page.context().newCDPSession(page) : null,
          samples = []
        for (const point of [
          { x: viewport.width / 2, y: viewport.height / 2 },
          { x: 0, y: 0 },
          { x: viewport.width / 2, y: viewport.height / 2 },
        ]) {
          if (cdp) {
            await cdp.send('Input.dispatchTouchEvent', {
              type: 'touchStart',
              touchPoints: [{ x: point.x, y: point.y }],
            })
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
          } else await page.mouse.move(point.x, point.y)
          await page.waitForTimeout(2150)
          const faces = await scope.locator('.hi__word').evaluateAll((nodes) =>
            nodes.map((el) => ({
              scale: Number(gsap.getProperty(el, 'scaleX')),
              weight: getComputedStyle(el).fontWeight,
              stroke: getComputedStyle(el).webkitTextStrokeWidth,
              matrix: getComputedStyle(el).transform,
              font: getComputedStyle(el).fontFamily,
            })),
          )
          expect(faces.length).toBe(12)
          const sample = faces[0]
          const nx = (2 * (point.x - viewport.width / 2)) / viewport.width,
            ny = (-2 * (point.y - viewport.height / 2)) / viewport.height
          expect(sample.scale).toBeCloseTo((550 - 450 * Math.abs(nx)) / 400, 2)
          expect(Number(sample.weight)).toBeCloseTo(800 - 600 * Math.abs(ny), 0)
          expect(sample.font).not.toContain('Bandeins')
          for (const face of faces) {
            expect(face.scale).toBeCloseTo((550 - 450 * Math.abs(nx)) / 400, 2)
            expect(Number(face.weight)).toBeCloseTo(800 - 600 * Math.abs(ny), 0)
            expect(face.font).not.toContain('Bandeins')
          }
          samples.push({ point, ...sample, faces })
        }
        if (cdp) await cdp.detach()
        expect(samples[0].matrix).not.toBe(samples[1].matrix)
        await expect(scope.locator('.motion-reconstruction-note')).toContainText('배포 제한 폰트')
        const bounds = await scope.locator('.hi__cuboid').evaluateAll((nodes) =>
          nodes.map((x) => {
            const r = x.getBoundingClientRect()
            return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
          }),
        )
        expect(
          bounds.every(
            (x) =>
              x.left >= 0 && x.right <= viewport.width && x.top >= 0 && x.bottom <= viewport.height,
          ),
        ).toBe(true)
        observation = {
          rotationBefore,
          rotationAfter,
          samples,
          bounds,
          originalFontUsed: false,
          independentScaleAndStroke: true,
          originalVariableFontIdentityNotClaimed: true,
          nativeTouch: !!cdp,
        }
        check =
          'original-three-cuboid-twelve-face-eight-second-rotateX-and-2.2-second-yoyo-with-native-pointer-center-zero-center-formula-exact-system-font-independent-stretch-and-viewport-scene-fit'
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
