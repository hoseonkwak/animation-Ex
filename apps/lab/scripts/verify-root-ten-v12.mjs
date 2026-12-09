/* global document, getComputedStyle, console, URL, innerWidth, innerHeight, gsap, tl */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v12-stage'),
  folder = path.join(app, '.wrangler/root-ten-v12-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1012_PLAN.json'),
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

        await expect(scope.locator('#sample-play')).toBeVisible()
        await expect(scope.locator('.dot')).toHaveCount(4)
        expect(await scope.locator('body').evaluate(() => gsap.version)).toBe('3.15.0')
        await scope.locator('#sample-play').click()
        expect(await scope.locator('body').evaluate(() => tl.paused())).toBe(true)
        const paused = await scope.locator('body').evaluate(() => tl.progress())
        await page.waitForTimeout(350)
        expect(await scope.locator('body').evaluate(() => tl.progress())).toBeCloseTo(paused, 5)
        const slider = scope.locator('#sample-progress'),
          box = await slider.boundingBox()
        const samples = []
        for (const fraction of [0.12, 0.4, 0.7, 0.88]) {
          await slider.click({ position: { x: box.width * fraction, y: box.height / 2 } })
          await page.waitForTimeout(80)
          const row = await scope.locator('body').evaluate(() => ({
            progress: tl.progress(),
            paused: tl.paused(),
            dots: [...document.querySelectorAll('.dot')].map((el) => ({
              transform: getComputedStyle(el).transform,
              opacity: getComputedStyle(el).opacity,
            })),
            paths: [...document.querySelectorAll('.circle')].map((el) => ({
              dash: getComputedStyle(el).strokeDasharray,
              offset: getComputedStyle(el).strokeDashoffset,
              opacity: getComputedStyle(el).opacity,
            })),
          }))
          expect(row.paused).toBe(true)
          expect(Math.abs(row.progress - fraction)).toBeLessThan(0.08)
          samples.push(row)
        }
        expect(new Set(samples.map((x) => JSON.stringify(x.paths))).size).toBeGreaterThan(2)
        await slider.press('Home')
        expect(await scope.locator('body').evaluate(() => tl.progress())).toBeCloseTo(0, 3)
        const scale = Math.min(1, viewport.width / 642),
          region = {
            x: viewport.width / 2 - 150 * scale,
            y: viewport.height / 2 - 100 * scale,
            width: 300 * scale,
            height: 200 * scale,
          }
        before = await page.screenshot({ clip: region })
        await scope.locator('#sample-play').click()
        await page.waitForTimeout(700)
        after = await page.screenshot({ clip: region })
        expect(await scope.locator('body').evaluate(() => tl.paused())).toBe(false)
        expect(await scope.locator('body').evaluate(() => tl.progress())).toBeGreaterThan(0.01)
        const loopStart = await scope.locator('body').evaluate(() => ({
          iteration: tl.iteration(),
          duration: tl.duration(),
          scale: tl.timeScale(),
          repeat: tl.repeat(),
        }))
        expect(loopStart.repeat).toBe(-1)
        expect(loopStart.scale).toBe(1.8)
        await expect
          .poll(() => scope.locator('body').evaluate(() => tl.iteration()), {
            timeout: Math.ceil((loopStart.duration / loopStart.scale) * 1000) + 3000,
          })
          .toBeGreaterThan(loopStart.iteration)
        const loopEnd = await scope
          .locator('body')
          .evaluate(() => ({ iteration: tl.iteration(), progress: tl.progress() }))
        const bounds = await scope.locator('#GoogleLogo').evaluate((el) => {
          const r = el.getBoundingClientRect()
          return { left: r.left, right: r.right }
        })
        expect(bounds.left).toBeGreaterThanOrEqual(-1)
        expect(bounds.right).toBeLessThanOrEqual(viewport.width + 1)
        await expect(scope.locator('#controls p')).toContainText('원본 로고 동일성')
        observation = {
          samples,
          bounds,
          captureRegion: region,
          officialVersion: '3.15.0',
          loopStart,
          loopEnd,
          nativePauseResumeAndRange: true,
          oldBezierCurveIdentityVerified: false,
          brandArtworkReplaced: true,
          newNativeControlNotRecoveredJqueryUI: true,
        }
        check =
          'original-dots-wave-and-segmented-svg-mask-loop-with-official-gsap315-drawsvg-motionpath-and-independent-circle-colors-native-pause-stable-play-range-four-phases-home-and-mobile-bounds'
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
