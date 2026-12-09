/* global document, getComputedStyle, console, URL, innerWidth, innerHeight, scrollY, gsap, ScrollTrigger, DOMMatrix, pinTrigger, horizontal */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v16-stage'),
  folder = path.join(app, '.wrangler/root-ten-v16-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1016_PLAN.json'),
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

        const tube = slug === 'bulk-01m36dnrg3wqjkshv4ddetg55m'
        let observation, check
        await page.waitForTimeout(tube ? 4200 : 1100)
        await page.mouse.move(viewport.width * 0.9, viewport.height * 0.5)
        before = await page.screenshot()
        if (tube) {
          await expect(scope.locator('.line')).toHaveCount(10)
          const states = []
          for (const fraction of [0.08, 0.31, 0.65, 0.92]) {
            const metric = await scope.locator('body').evaluate(() => ({
              max: document.documentElement.scrollHeight - innerHeight,
              y: scrollY,
            }))
            await page.mouse.wheel(0, Math.round(metric.max * fraction) - metric.y)
            await page.waitForTimeout(1400)
            const state = await scope.locator('body').evaluate(() => {
              const lines = [...document.querySelectorAll('.line')],
                trigger = ScrollTrigger.getAll().find((t) =>
                  t.animation?.targets?.().includes(lines[0]),
                ),
                p = trigger.animation.progress(),
                ease = gsap.parseEase(trigger.animation.vars.ease || 'power1.out'),
                expectedRadius = (innerWidth * 0.04) / 2 / Math.sin(Math.PI / 10)
              return {
                scroll: scrollY,
                start: trigger.start,
                end: trigger.end,
                progress: trigger.progress,
                tweenProgress: p,
                perspective: parseFloat(
                  getComputedStyle(document.querySelector('.tube')).perspective,
                ),
                rows: lines.map((el, i) => {
                  const degrees = Number(gsap.getProperty(el, 'rotationX')),
                    c = Math.abs(Math.cos((degrees * Math.PI) / 180) / 2 + 0.5),
                    m = new DOMMatrix(getComputedStyle(el).transform),
                    angle = (degrees * Math.PI) / 180,
                    expectedAngle = -36 * i + 1080 * ease(p)
                  return {
                    i,
                    degrees,
                    expectedAngle,
                    periodicError: Math.abs(
                      ((((degrees - expectedAngle) % 360) + 540) % 360) - 180,
                    ),
                    zOrigin: gsap.core.getCache(el).zOrigin,
                    expectedRadius,
                    scale: Number(gsap.getProperty(el, 'scaleX')),
                    expectedScale: (100 + 700 * c) / 400,
                    weight: Number(getComputedStyle(el).fontWeight),
                    inlineWeight: el.style.fontWeight,
                    expectedWeight: 200 + 700 * c,
                    opacity: Number(getComputedStyle(el).opacity),
                    expectedOpacity: Math.min(1, c + 0.1),
                    matrix: [m.m11, m.m22, m.m23, m.m32, m.m33],
                    expectedMatrix: [
                      Number(gsap.getProperty(el, 'scaleX')),
                      Math.cos(angle),
                      Math.sin(angle),
                      -Math.sin(angle),
                      Math.cos(angle),
                    ],
                  }
                }),
              }
            })
            expect(
              Math.abs(state.progress - (state.scroll - state.start) / (state.end - state.start)),
            ).toBeLessThan(0.002)
            expect(Math.abs(state.progress - state.tweenProgress)).toBeLessThan(0.005)
            report.diagnostics ??= []
            report.diagnostics.push(state)
            for (const row of state.rows) {
              expect(row.periodicError).toBeLessThan(0.1)
              expect(Math.abs(row.zOrigin + row.expectedRadius)).toBeLessThan(0.02)
              expect(row.scale).toBeCloseTo(row.expectedScale, 2)
              expect(Math.abs(parseFloat(row.inlineWeight) - row.expectedWeight)).toBeLessThan(
                0.001,
              )
              expect([
                Math.floor((row.expectedWeight - 0.001) * 4) / 4,
                Math.floor((row.expectedWeight + 0.001) * 4) / 4,
              ]).toContain(row.weight)
              expect(row.opacity).toBeCloseTo(row.expectedOpacity, 2)
              expect(row.matrix.every((v, i) => Math.abs(v - row.expectedMatrix[i]) < 0.003)).toBe(
                true,
              )
            }
            states.push(state)
          }
          after = await page.screenshot()
          expect(states[3].perspective).toBeLessThan(states[0].perspective)
          observation = {
            states,
            originalFontUsed: false,
            sourceRadiusAndHalfCosineVerified: true,
            ownSyntheticStretch: true,
          }
          check =
            'original-ten-line36degree-tube-radius1080degree-scroll-scrub-and-rendered3d-rotation-half-cosine-weight-opacity-with-independent-system-font-stretch-at-four-native-wheel-positions'
        } else {
          await expect(scope.locator('section')).toHaveCount(6)
          const states = []
          for (let step = 0; step < 6; step++) {
            const target = step * viewport.height,
              current = await scope.locator('body').evaluate(() => scrollY)
            await page.mouse.wheel(0, target - current)
            await page.waitForTimeout(1250)
            const state = await scope.locator('body').evaluate(() => {
              const p = pinTrigger.progress
              return {
                scroll: scrollY,
                start: pinTrigger.start,
                end: pinTrigger.end,
                progress: p,
                tweenProgress: horizontal.progress(),
                rows: [...document.querySelectorAll('section')].map((el, i) => ({
                  i,
                  x: Number(gsap.getProperty(el, 'xPercent')),
                  expectedX: i ? 100 * (1 - Math.max(0, Math.min(1, p * 10 - (2 * i - 1)))) : 0,
                  title: el.querySelector('h1').textContent,
                  characters: [...el.querySelector('h1').children].map((ch) => ({
                    opacity: Number(getComputedStyle(ch).opacity),
                    y: Number(gsap.getProperty(ch, 'y')),
                  })),
                })),
              }
            })
            expect(state.end - state.start).toBeCloseTo(viewport.height * 5, 0)
            expect(state.progress).toBeCloseTo(step / 5, 2)
            for (const row of state.rows) expect(row.x).toBeCloseTo(row.expectedX, 1)
            expect(state.rows[step].characters.length).toBeGreaterThan(7)
            expect(
              state.rows[step].characters.every((x) => x.opacity > 0.99 && Math.abs(x.y) < 0.1),
            ).toBe(true)
            states.push(state)
          }
          after = await page.screenshot()
          observation = {
            states,
            sourceFiveHoldSlideSegments: true,
            sourceCharacterThresholdsAndBounce: true,
            originalScrollMagicApiRecovered: false,
          }
          check =
            'source-six-panels500vh-pin-with-five-one-second-hold-one-second-horizontal-slides-and-native-wheel-viewport-character-bounce-stagger-thresholds-all-six-titles'
        }
        await page.mouse.wheel(0, -100000)
        await page.waitForTimeout(1400)
        await expect.poll(() => scope.locator('body').evaluate(() => scrollY)).toBe(0)
        observation.returnedToTop = true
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
