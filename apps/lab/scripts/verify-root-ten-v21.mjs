/* global DOMMatrix, requestAnimationFrame, document, getComputedStyle, console, URL, innerWidth, innerHeight,  */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v21-stage'),
  folder = path.join(app, '.wrangler/root-ten-v21-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1021_PLAN.json'),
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
        await page.waitForTimeout(1300)
        before = await page.screenshot()
        const app = scope.locator('#app'),
          read = () =>
            app.evaluate((el) => {
              const snap = el.motionParallaxSnapshot,
                r = el.getBoundingClientRect()
              return {
                snapshot: snap,
                frozen:
                  Object.isFrozen(snap) &&
                  Object.isFrozen(snap.states) &&
                  snap.states.every(
                    (p) => Object.isFrozen(p) && Object.values(p).every(Object.isFrozen),
                  ),
                app: { x: r.x, y: r.y, width: r.width, height: r.height },
                cards: [...el.querySelectorAll('.motion-card')].map((c) => {
                  const matrix = (n) => {
                      const m = new DOMMatrix(getComputedStyle(n).transform)
                      return { a: m.a, d: m.d, x: m.e, y: m.f }
                    },
                    p = c.querySelector('.motion-profile'),
                    b = p.getBoundingClientRect()
                  return {
                    selected: c.dataset.selected,
                    x: matrix(c),
                    image: matrix(c.querySelector('.motion-main-image')),
                    scale: matrix(c.querySelector('.motion-img')),
                    profile: matrix(p),
                    profileBounds: { x: b.x, y: b.y, right: b.right, bottom: b.bottom },
                    blur: getComputedStyle(c.querySelector('.motion-shade')).backdropFilter,
                    decoded: [...c.querySelectorAll('img')].every(
                      (x) => x.complete && x.naturalWidth === 600,
                    ),
                  }
                }),
              }
            }),
          observeTwoFrames = () =>
            app.evaluate(
              (el) =>
                new Promise((resolve) =>
                  requestAnimationFrame(() => {
                    const before = el.motionParallaxSnapshot
                    requestAnimationFrame(() =>
                      resolve({ before, after: el.motionParallaxSnapshot }),
                    )
                  }),
                ),
            ),
          verifyPhysics = (pair) => {
            expect(pair.after.frames).toBe(pair.before.frames + 1)
            for (let i = 0; i < 4; i++)
              for (const key of Object.keys(pair.before.states[i])) {
                const p = { ...pair.before.states[i][key] }
                expect(pair.after.states[i][key].target).toBe(p.target)
                for (const dt of pair.after.steps) {
                  p.v += ((170 * (p.target - p.x) - 26 * p.v) / p.m) * dt
                  p.x += p.v * dt
                }
                expect(pair.after.states[i][key].x).toBeCloseTo(p.x, 8)
                expect(pair.after.states[i][key].v).toBeCloseTo(p.v, 8)
              }
          }
        const initial = await read()
        expect(initial.frozen).toBe(true)
        expect(initial.cards.every((x) => x.decoded)).toBe(true)
        const start = { x: initial.app.x + initial.app.width * 0.7, y: 350 }
        await page.mouse.move(start.x, start.y)
        await page.mouse.down()
        await page.mouse.move(start.x - 100, start.y, { steps: 5 })
        await page.waitForTimeout(300)
        const dragging = await read(),
          dragPhysics = await observeTwoFrames()
        verifyPhysics(dragPhysics)
        expect(dragging.snapshot.index).toBe(0)
        expect(dragging.snapshot.states[0].x.target).toBe(-20)
        await page.waitForTimeout(700)
        await page.mouse.up()
        await page.waitForTimeout(1300)
        const returned = await read()
        expect(returned.snapshot.index).toBe(0)
        expect(returned.cards[0].x.x).toBeCloseTo(80, 1)
        const swipe = async () => {
          const positions = [
            { x: initial.app.x + initial.app.width * 0.85, y: 350 },
            { x: initial.app.x + initial.app.width * 0.25, y: 350 },
          ]
          if (viewport.width < 640) {
            const cdp = await page.context().newCDPSession(page)
            await cdp.send('Input.dispatchTouchEvent', {
              type: 'touchStart',
              touchPoints: [{ ...positions[0], id: 1, radiusX: 3, radiusY: 3 }],
            })
            await cdp.send('Input.dispatchTouchEvent', {
              type: 'touchMove',
              touchPoints: [{ ...positions[1], id: 1, radiusX: 3, radiusY: 3 }],
            })
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
            await cdp.detach()
          } else {
            await page.mouse.move(positions[0].x, positions[0].y)
            await page.mouse.down()
            await page.mouse.move(positions[1].x, positions[1].y, { steps: 5 })
            await page.mouse.up()
          }
          await page.waitForTimeout(1500)
        }
        const states = []
        for (let n = 1; n <= 3; n++) {
          await swipe()
          const s = await read()
          expect(s.snapshot.index).toBe(n)
          for (let i = 0; i < 4; i++) {
            const expected = (i - n) * 276 + 80
            expect(s.cards[i].x.x).toBeCloseTo(expected, 1)
            expect(s.cards[i].x.y).toBe(200)
            expect(s.cards[i].image.x).toBeCloseTo(-380 + ((s.cards[i].x.x + 196) * 360) / 552, 1)
          }
          states.push(s)
        }
        await swipe()
        expect((await read()).snapshot.index).toBe(3)
        await scope.locator('.motion-card[data-selected="true"] .motion-profile').click()
        await page.waitForTimeout(150)
        const profilePhysics = await observeTwoFrames()
        verifyPhysics(profilePhysics)
        await page.waitForTimeout(1700)
        const expanded = await read(),
          selected = expanded.cards[3]
        expect(expanded.snapshot.active).toBe(true)
        expect(selected.scale.a).toBeCloseTo(2.2, 2)
        expect(selected.profile.x).toBeCloseTo(-53, 1)
        expect(selected.profile.y).toBeCloseTo(-337, 1)
        expect(selected.profile.a).toBeCloseTo(2.5, 2)
        expect(selected.profileBounds.x).toBeGreaterThanOrEqual(0)
        expect(selected.profileBounds.right).toBeLessThanOrEqual(viewport.width)
        expect(selected.profileBounds.y).toBeGreaterThanOrEqual(0)
        expect(selected.profileBounds.bottom).toBeLessThanOrEqual(viewport.height)
        await expect(scope.locator('#detailName')).toHaveText('Studio 04')
        await expect(scope.locator('#follow')).toBeDisabled()
        after = await page.screenshot()
        await scope.locator('#cross').press('Escape')
        await page.waitForTimeout(1700)
        expect((await read()).snapshot.active).toBe(false)
        for (let i = 0; i < 3; i++) {
          await scope
            .locator('.motion-card[data-selected="true"] .motion-profile')
            .press('ArrowLeft')
          await page.waitForTimeout(1200)
        }
        expect((await read()).snapshot.index).toBe(0)
        await scope.locator('.motion-profile').first().press('Enter')
        await page.waitForTimeout(1800)
        expect((await read()).snapshot.active).toBe(true)
        await scope.locator('#cross').click()
        await page.waitForTimeout(1800)
        expect((await read()).snapshot.active).toBe(false)
        observation = {
          initial,
          dragging,
          dragPhysics,
          returned,
          states,
          profilePhysics,
          expanded,
          nativeTouch: viewport.width < 640,
          independentSpringNotOriginalSdk: true,
        }
        check =
          'source-four-card276px-step80px-base200px-y-background-parallax-and-selected-profile53x3372point5scale4pxblur-native-speed-swipe-clamp-keyboard-open-close-with-independent17026-mass2-spring-substep-equations-and-actual-rendered-matrices'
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
