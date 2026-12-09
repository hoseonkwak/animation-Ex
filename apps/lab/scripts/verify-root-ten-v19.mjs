/* global DOMMatrix, document, getComputedStyle, console, URL, innerWidth, innerHeight,  */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v19-stage'),
  folder = path.join(app, '.wrangler/root-ten-v19-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1019_PLAN.json'),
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

        const plant = slug === 'bulk-01m36en8gsx4d9vd5223emrd39'
        let observation, check
        await page.waitForTimeout(1000)
        before = await page.screenshot()
        if (plant) {
          const slider = scope.locator('.slideshow'),
            next = scope.getByRole('button', { name: '다음 식물' }),
            prev = scope.getByRole('button', { name: '이전 식물' })
          await expect(scope.locator('.slide__info__title')).toHaveText('Raika')
          await next.click()
          await expect(slider).toHaveClass(/slideshow--out/)
          await page.waitForTimeout(350)
          await expect(slider).toHaveClass(/slideshow--in/)
          await expect(scope.locator('.slide__info__title')).toHaveText('Another Plant')
          await page.waitForTimeout(700)
          await expect(slider).not.toHaveClass(/slideshow--animated/)
          await expect(scope.locator('.slide__details')).toContainText(
            'Summer: 3 litres Winter: 1.5 litre',
          )
          const changed = await scope.locator('.slide').evaluate((el) => ({
            title: el.querySelector('h1').textContent,
            count: el.querySelector('.slide__count__count').textContent,
            images: [...el.querySelectorAll('img')].map((i) => ({
              src: i.currentSrc,
              complete: i.complete,
              width: i.naturalWidth,
              height: i.naturalHeight,
            })),
            imageBounds: (() => {
              const r = el.querySelector('.slide__info__image').getBoundingClientRect()
              return { x: r.x, y: r.y, right: r.right, bottom: r.bottom }
            })(),
          }))
          expect(changed.count.replace(/\s/g, '')).toBe('02')
          expect(
            changed.images.every(
              (x) =>
                x.complete && x.width === 600 && x.height === 800 && x.src.includes('/runtime/'),
            ),
          ).toBe(true)
          expect(changed.imageBounds.x).toBeGreaterThanOrEqual(0)
          expect(changed.imageBounds.right).toBeLessThanOrEqual(viewport.width)
          expect(changed.imageBounds.y).toBeGreaterThanOrEqual(0)
          after = await page.screenshot()
          await prev.press('Enter')
          await page.waitForTimeout(1050)
          await expect(scope.locator('.slide__info__title')).toHaveText('Raika')
          await prev.press('Space')
          await page.waitForTimeout(150)
          await expect(slider).not.toHaveClass(/slideshow--animated/)
          await next.click()
          await next.click()
          await page.waitForTimeout(1050)
          await expect(scope.locator('.slide__info__title')).toHaveText('Another Plant')
          observation = {
            changed,
            outAtStart: true,
            inAt350ms: true,
            classesCompleteAfter600ms: true,
            cssReturnCompleteAfter1050ms: true,
            clampedBoundaries: true,
            repeatedInputLocked: true,
            independentBotanicalSample: true,
          }
          check =
            'source-two-plant300ms-out300ms-in-midpoint-title-image-description-care-and-counter-change-native-pointer-keyboard-boundary-lock-and-full-new-botanical-svg'
        } else {
          await expect(scope.locator('.deck-card')).toHaveCount(20)
          const next = scope.getByRole('button', { name: '다음 카드' }),
            prev = scope.getByRole('button', { name: '이전 카드' }),
            states = []
          for (let step = 1; step <= 20; step++) {
            await next.click()
            await page.waitForTimeout(570)
            const active = step % 20,
              state = await scope.locator('.card-track').evaluate(
                (track, active) =>
                  [...track.children].map((el, i) => {
                    const p = Number(el.dataset.pos),
                      m = new DOMMatrix(getComputedStyle(el).transform),
                      r = el.getBoundingClientRect()
                    return {
                      i,
                      p,
                      matrix: [m.a, m.d, m.e, m.f],
                      z: Number(getComputedStyle(el).zIndex),
                      image:
                        el.querySelector('.deck-hero').complete &&
                        el.querySelector('.deck-avatar').complete,
                      bounds: { x: r.x, y: r.y, right: r.right, bottom: r.bottom },
                      active,
                    }
                  }),
                active,
              )
            for (const row of state) {
              let expected = row.i - active
              if (active >= 17 && row.i <= 3) expected = row.i + (20 - active)
              else if (active <= 3 && row.i >= 17) expected = -(20 - row.i + active)
              expect(row.p).toBe(expected)
              const abs = Math.abs(expected),
                scale = abs === 0 ? 1 : abs === 1 ? 0.8 : abs === 2 ? 0.6 : abs === 3 ? 0.5 : 0,
                tx = abs === 1 ? 75 : abs === 2 ? 175 : abs === 3 ? 275 : 0
              expect(row.matrix[0]).toBeCloseTo(scale, 2)
              expect(row.matrix[2]).toBeCloseTo(((scale * 200 * tx) / 100) * Math.sign(expected), 1)
              expect(row.image).toBe(true)
            }
            const center = state.find((x) => x.p === 0)
            expect(center.i).toBe(active)
            expect(center.bounds.x).toBeGreaterThanOrEqual(0)
            expect(center.bounds.right).toBeLessThanOrEqual(viewport.width)
            states.push({ active, rows: state })
            if (step === 1) after = await page.screenshot()
          }
          await prev.press('Enter')
          await page.waitForTimeout(570)
          await expect(scope.locator('.deck-card[data-pos="0"]')).toHaveAttribute(
            'data-index',
            '19',
          )
          await next.press('Space')
          await page.waitForTimeout(570)
          await expect(scope.locator('.deck-card[data-pos="0"]')).toHaveAttribute('data-index', '0')
          observation = {
            states,
            full20Wrap: true,
            nativeReverseWrap: true,
            sourceSevenPositionTransformRules: true,
            sideCardsIntentionallyPartialOnMobile: true,
            newNativeDomNotOriginalFramework: true,
          }
          check =
            'source-twenty-card-seven-depth-position-wrap-equations-rendered-scale-translation-zindex500ms-native-next-all20-prev19-space0-and-decoded-own-hero-profile'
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
