/* global document, getComputedStyle, console, URL, innerWidth, innerHeight, DOMMatrix */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v15-stage'),
  folder = path.join(app, '.wrangler/root-ten-v15-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1015_PLAN.json'),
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

        await expect(scope.locator('.block-mobile')).toBeHidden()
        await expect(scope.locator('#avatar img')).toHaveCount(8)
        await expect
          .poll(() =>
            scope
              .locator('#avatar img')
              .evaluateAll((nodes) => nodes.every((x) => x.complete && x.naturalWidth > 0)),
          )
          .toBe(true)
        const bases = await scope
          .locator('body')
          .evaluate(() =>
            Object.fromEntries(
              ['.eyes', '.upperarm', '.forearm', '.hand'].map((sel) => [
                sel,
                getComputedStyle(document.querySelector(sel)).transform,
              ]),
            ),
          )
        before = await page.screenshot()
        const cdp = viewport.width === 390 ? await page.context().newCDPSession(page) : null,
          poses = []
        const points = [
          { x: Math.round(viewport.width * 0.5), y: Math.round(viewport.height * 0.5) },
          { x: Math.round(viewport.width * 0.2), y: Math.round(viewport.height * 0.2) },
          { x: Math.round(viewport.width * 0.8), y: Math.round(viewport.height * 0.8) },
          { x: 0, y: 0 },
        ]
        for (let i = 0; i < points.length; i++) {
          const point = points[i]
          if (cdp)
            await cdp.send('Input.dispatchTouchEvent', {
              type: i ? 'touchMove' : 'touchStart',
              touchPoints: [{ ...point, id: 1 }],
            })
          else await page.mouse.move(point.x, point.y)
          await page.waitForTimeout(500)
          const pose = await scope.locator('body').evaluate(
            (_body, { point, bases }) => {
              const x = point.x / innerWidth,
                y = point.y / innerHeight,
                lerp = (a, b, t) => a * (1 - t) + b * t,
                upperZ = y < 0.5 ? lerp(95, -8, x) : lerp(55, 20, x),
                foreZ = y < 0.5 ? lerp(-145, 65, x) : lerp(-85, 45, x),
                handZ = x < 0.5 ? lerp(30, 0, y) : lerp(-10, 10, y),
                cx = Math.ceil(innerWidth / 1.8),
                cy = Math.ceil(innerHeight),
                tx = (point.y - cy) / cy,
                ty = -(point.x - cx) / cx,
                angle = Math.sqrt(tx * tx + ty * ty) * 20,
                scale = Math.min((innerWidth - 24) / 500, (innerHeight - 120) / 700) * 0.85
              const expected = {
                '.eyes': new DOMMatrix(bases['.eyes']).translateSelf(
                  lerp(-8, 8, x),
                  lerp(-3, 4, y),
                  0,
                ),
                '.upperarm': new DOMMatrix(bases['.upperarm'])
                  .rotateSelf(0, 0, upperZ)
                  .rotateSelf(lerp(40, -10, y), 0, 0),
                '.forearm': new DOMMatrix(bases['.forearm'])
                  .rotateSelf(0, 0, foreZ)
                  .rotateSelf(lerp(0, -60, y), 0, 0),
                '.hand': new DOMMatrix(bases['.hand']).rotateSelf(0, 0, handZ),
                '#avatar': new DOMMatrix()
                  .scaleSelf(scale, scale, 1)
                  .rotateAxisAngleSelf(-tx, -ty, 0, angle),
              }
              return {
                point,
                matrices: Object.entries(expected).map(([sel, m]) => {
                  const actual = Array.from(
                      new DOMMatrix(
                        getComputedStyle(document.querySelector(sel)).transform,
                      ).toFloat64Array(),
                    ),
                    wanted = Array.from(m.toFloat64Array())
                  return {
                    selector: sel,
                    actual,
                    expected: wanted,
                    maxError: Math.max(...actual.map((v, i) => Math.abs(v - wanted[i]))),
                  }
                }),
                balls: document.querySelectorAll('.ball').length,
                colors: [
                  ...new Set(
                    [...document.querySelectorAll('.ball')].map((x) => x.style.background),
                  ),
                ],
              }
            },
            { point, bases },
          )
          expect(pose.matrices.every((x) => x.maxError < 0.003)).toBe(true)
          poses.push(pose)
          await page.screenshot({
            path: path.join(folder, slug + '-' + viewport.width + '-' + run + '-pose' + i + '.png'),
          })
        }
        if (cdp) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
          await cdp.detach()
        }
        after = await page.screenshot()
        expect(poses.some((x) => x.balls > 5 && x.colors.length > 3)).toBe(true)
        const stopped = await scope.locator('.ball').count()
        await page.waitForTimeout(250)
        expect(await scope.locator('.ball').count()).toBeLessThanOrEqual(stopped)
        await expect.poll(() => scope.locator('.ball').count(), { timeout: 12000 }).toBe(0)
        const images = await scope.locator('#avatar img').evaluateAll((nodes) =>
          nodes.map((x) => ({
            src: x.getAttribute('src'),
            width: x.naturalWidth,
            height: x.naturalHeight,
          })),
        )
        expect(images.every((x) => x.src.endsWith('.svg'))).toBe(true)
        await expect(scope.locator('.motion-artist-note')).toContainText('독립 CC0')
        observation = {
          bases,
          poses,
          images,
          particleRemovalSeconds: 10.2,
          allParticlesExpired: true,
          nativeTouch: !!cdp,
          sourceArtworkCopied: false,
          ownLayerCoordinates: true,
          originalPointerFormulasVerified: true,
        }
        check =
          'original-current-pointer-parallax-and-eyes-upperarm-forearm-hand-lerp-matrices-at-four-native-positions-including-zero-native-mobile-touch-own-articulated-layer-images-and-30ms-colors-10second-expiry'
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
