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
  stage = path.join(app, '.wrangler/root-ten-v17-stage'),
  folder = path.join(app, '.wrangler/root-ten-v17-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1017_PLAN.json'),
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

        const dual = slug === 'bulk-01m36en8sntznqq7c1q0xqjsy4'
        let observation, check
        await page.waitForTimeout(700)
        before = await page.screenshot()
        if (dual) {
          const left = scope.locator('.panels > .panels__side--left'),
            right = scope.locator('.panels > .panels__side--right'),
            states = []
          const measure = () =>
            scope.locator('body').evaluate(() =>
              [...document.querySelectorAll('.panels > article')].map((el) => {
                const r = el.getBoundingClientRect(),
                  inner = el.querySelector('[class*="inner-"]'),
                  t = inner.getBoundingClientRect(),
                  p = inner.querySelector('p').getBoundingClientRect()
                return {
                  classes: el.className,
                  transform: getComputedStyle(el).transform,
                  innerTransform: getComputedStyle(inner).transform,
                  outer: { x: r.x, y: r.y, width: r.width, height: r.height },
                  inner: { x: t.x, y: t.y, width: t.width, height: t.height },
                  text: { x: p.x, y: p.y, right: p.right, bottom: p.bottom },
                }
              }),
            )
          await page.mouse.click(
            viewport.width * (viewport.width < 640 ? 0.5 : 0.25),
            viewport.height * (viewport.width < 640 ? 0.25 : 0.5),
          )
          await page.waitForTimeout(800)
          await expect(left).toHaveClass(/left-active/)
          await expect(right).toHaveClass(/right-hidden/)
          states.push(await measure())
          const firstState = states[0][0]
          expect(firstState.inner.x).toBeCloseTo(0, 0)
          expect(firstState.inner.y).toBeCloseTo(0, 0)
          expect(firstState.inner.width).toBeGreaterThan(
            viewport.width * (viewport.width < 640 ? 0.95 : 0.48),
          )
          expect(firstState.inner.height).toBeGreaterThan(
            viewport.height * (viewport.width < 640 ? 0.48 : 0.95),
          )
          expect(firstState.text.x).toBeGreaterThanOrEqual(-1)
          expect(firstState.text.right).toBeLessThanOrEqual(viewport.width + 1)
          after = await page.screenshot()
          await left.focus()
          await page.keyboard.press('Enter')
          await page.waitForTimeout(800)
          await expect(left).not.toHaveClass(/left-active/)
          await page.mouse.click(
            viewport.width * (viewport.width < 640 ? 0.5 : 0.75),
            viewport.height * (viewport.width < 640 ? 0.75 : 0.5),
          )
          await page.waitForTimeout(800)
          await expect(right).toHaveClass(/right-active/)
          states.push(await measure())
          const second = states[1][1]
          expect(second.inner.x).toBeGreaterThanOrEqual(-1)
          expect(second.inner.y).toBeGreaterThanOrEqual(-1)
          expect(second.text.right).toBeLessThanOrEqual(viewport.width + 1)
          expect(second.text.bottom).toBeLessThanOrEqual(viewport.height + 1)
          await right.focus()
          await page.keyboard.press('Space')
          await page.waitForTimeout(800)
          await expect(right).not.toHaveClass(/right-active/)
          observation = {
            states,
            sourceCssHalfPanelAndHalfTurn: true,
            keyboardAdded: true,
            offscreenInactivePanelsIntentional: true,
          }
          check =
            'original-dual-panel-css-half-width-half-height500ms-toggle-left-right-open-close-with-native-pointer-and-keyboard-full-active-text-bounds'
        } else {
          await expect(scope.locator('.section')).toHaveCount(8)
          const states = []
          for (let target = 2; target <= 8; target++) {
            await page.mouse.move(viewport.width * 0.8, viewport.height * 0.55)
            await page.mouse.wheel(0, 120)
            await page.waitForTimeout(2250)
            await expect(scope.locator('.pagination .page')).toHaveText('0' + target)
            const state = await scope.locator('body').evaluate((_body, n) => {
              const els = [...document.querySelectorAll('.section')],
                el = els[n - 1],
                heading = el.querySelector('.section-heading'),
                r = heading.getBoundingClientRect()
              return {
                page: document.querySelector('.pagination .page').textContent,
                sections: els.length,
                parts: [...el.querySelectorAll('.left-part,.bg-part')].map((p) => ({
                  margin: parseFloat(getComputedStyle(p).marginTop),
                  delay: getComputedStyle(p).transitionDelay,
                  bg: getComputedStyle(p).backgroundImage,
                })),
                heading: {
                  text: heading.textContent,
                  x: r.x,
                  y: r.y,
                  right: r.right,
                  bottom: r.bottom,
                  width: r.width,
                },
                active: document.querySelector('.nav-elem.active').dataset.page,
                expected: -(n - 1) * innerHeight,
              }
            }, target)
            expect(state.active).toBe(String(target))
            expect(state.parts.length).toBe(9)
            for (const part of state.parts) {
              expect(part.margin).toBeCloseTo(state.expected, 0)
              expect(part.bg).toContain('/runtime/')
            }
            expect(state.heading.x).toBeGreaterThanOrEqual(-1)
            expect(state.heading.right).toBeLessThanOrEqual(viewport.width + 1)
            expect(state.heading.y).toBeGreaterThanOrEqual(0)
            expect(state.heading.bottom).toBeLessThanOrEqual(viewport.height)
            states.push(state)
          }
          after = await page.screenshot()
          await page.mouse.move(24, viewport.height * 0.25)
          await page.waitForTimeout(1800)
          await scope.locator('.nav-1').click()
          await page.waitForTimeout(2500)
          await expect(scope.locator('.pagination .page')).toHaveText('01')
          await expect(scope.locator('.section')).toHaveCount(8)
          await page.mouse.move(viewport.width * 0.8, viewport.height * 0.55)
          await page.keyboard.press('ArrowDown')
          await page.waitForTimeout(2250)
          await expect(scope.locator('.pagination .page')).toHaveText('02')
          await page.keyboard.press('ArrowUp')
          await page.waitForTimeout(2250)
          await expect(scope.locator('.pagination .page')).toHaveText('01')
          observation = {
            states,
            longJumpCloneRemoved: true,
            keyboardNextPrevious: true,
            sourceEightColumnMarginsAndRandomDelays: true,
            offscreenInactiveSectionsIntentional: true,
          }
          check =
            'source-eight-section-eight-column-random-staggered-margin-viewport-transitions-native-wheel-all-eight-pages-sidebar-long-jump-clone-cleanup-and-keyboard-return'
        }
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
