/* global URL, console, document, process, getComputedStyle, gsap, dizzyIsPlaying, blueCircle, back_pattern */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/local-visuals-v19-stage'),
  cat = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
let base
const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
}
const server = createServer(async (q, r) => {
  try {
    const u = new URL(q.url, base)
    if (u.pathname === '/') {
      r.setHeader('Content-Type', 'text/html')
      r.end(
        '<style>body{margin:0}iframe{display:block;border:0;width:100vw;height:100vh}</style><iframe sandbox="allow-scripts"></iframe>',
      )
      return
    }
    const [, , s, v, ...parts] = u.pathname.split('/'),
      c = cat[s],
      f = '/' + parts.join('/')
    if (!c || c.version !== v || !c.files.includes(f)) {
      r.writeHead(404)
      r.end()
      return
    }
    r.writeHead(200, {
      'Content-Type': mime[path.extname(f)] || 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
      'Content-Security-Policy': internalPreviewPolicy(`${base}/runtime/${s}/${v}/`, [], false),
    })
    r.end(await readFile(path.join(stage, u.pathname)))
  } catch (e) {
    r.writeHead(500)
    r.end(String(e))
  }
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
base = 'http://127.0.0.1:' + server.address().port

const repo = path.resolve(root, '../..'),
  plan = JSON.parse(
    await readFile(
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V19_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/local-visuals-v19-evidence')
await mkdir(output, { recursive: true })
for (const p of plan.items) {
  const c = cat[p.slug]
  for (const h of c.hashes)
    expect(sha(await readFile(path.join(stage, 'runtime', p.slug, c.version, h.path)))).toBe(
      h.sha256,
    )
  const m = JSON.parse(
    await readFile(path.join(stage, 'runtime', p.slug, c.version, 'RECONSTRUCTION.json'), 'utf8'),
  )
  expect(m.decision).toBe('D-080')
  expect(m.sourceSignature).toBe(p.sourceSignature)
  expect(m.sourceCanonicalUrl).toBe(c.canonicalUrl)
  if (p.authoredSupport)
    expect(sha(await readFile(path.join(root, p.authoredSupport.path)))).toBe(
      p.authoredSupport.sha256,
    )
}
let prior = []
try {
  prior = JSON.parse(
    await readFile(
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V19_BEHAVIOR.json'),
      'utf8',
    ),
  ).items
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
const report = { checkedAt: new Date().toISOString(), complete: false, items: [] },
  browser = await chromium.launch()
const measure = async (frame, slug) =>
  frame.evaluate((s) => {
    const rect = (e) => {
      const r = e.getBoundingClientRect()
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
    }
    const c = {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
    }
    if (s === 'bulk-01m36km8w06j79670rtrkefmpw')
      return {
        ...c,
        scene: rect(document.querySelector('svg')),
        eye: [...document.querySelectorAll('.eye')].map((e) => ({
          x: Number(gsap.getProperty(e, 'xPercent')),
          y: Number(gsap.getProperty(e, 'yPercent')),
          rect: rect(e),
        })),
        ears: [...document.querySelectorAll('.ear')].map((e) => ({
          x: Number(gsap.getProperty(e, 'xPercent')),
          y: Number(gsap.getProperty(e, 'yPercent')),
        })),
        innerFace: {
          x: Number(gsap.getProperty(document.querySelector('.inner-face'), 'xPercent')),
          y: Number(gsap.getProperty(document.querySelector('.inner-face'), 'yPercent')),
        },
        dizzyOpacity: getComputedStyle(document.querySelector('.dizzy')).opacity,
        eyeOpacity: getComputedStyle(document.querySelector('.eyes')).opacity,
        dizzyIsPlaying,
      }
    const canvas = document.querySelector('#animation-dots'),
      pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    let brightPixels = 0,
      dotsPixels = 0
    for (let i = 0; i < pixels.length; i += 4) {
      if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 120) brightPixels++
      if (pixels[i + 1] > 40 && pixels[i + 1] < 120) dotsPixels++
    }
    return {
      ...c,
      scene: rect(canvas),
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      brightPixels,
      dotsPixels,
      backgroundCircle: { ...blueCircle },
      backgroundLoaded: back_pattern.complete && back_pattern.naturalWidth > 0,
      patternWidth: document.querySelector('#animation-pattern').width,
    }
  }, slug)
const fits = (r, w, h) => r && r.x >= -1 && r.y >= -1 && r.right <= w + 1 && r.bottom <= h + 1
try {
  for (const p of plan.items)
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
    ])
      for (const run of [1, 2]) {
        const c = cat[p.slug],
          artifactSha256 = sha(JSON.stringify(c.hashes)),
          saved = prior.find(
            (x) =>
              x.slug === p.slug &&
              x.width === width &&
              x.run === run &&
              x.passed &&
              x.probeVersion === 'two-canvas-v2' &&
              x.version === c.version &&
              x.sourceSignature === p.sourceSignature &&
              x.artifactSha256 === artifactSha256,
          )
        if (saved) {
          report.items.push(saved)
          continue
        }
        const page = await browser.newPage({ viewport: { width, height } }),
          errors = [],
          warnings = [],
          blockedRequests = []
        page.on('pageerror', (e) => errors.push(String(e)))
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text())
          if (m.type() === 'warning') warnings.push(m.text())
        })
        await page.route('**/*', (r) => {
          if (
            new URL(r.request().url()).origin !== base ||
            !['GET', 'HEAD'].includes(r.request().method())
          ) {
            blockedRequests.push({ url: r.request().url(), method: r.request().method() })
            return r.abort()
          }
          return r.continue()
        })
        const row = {
          slug: p.slug,
          title: p.title,
          version: c.version,
          sourceSignature: p.sourceSignature,
          artifactSha256,
          width,
          height,
          run,
          sandbox: 'allow-scripts',
          probeVersion: 'two-canvas-v2',
          errors,
          warnings,
          blockedRequests,
          passed: false,
        }
        try {
          expect(c.origins).toEqual([])
          await page.goto(base)
          const nav = page.waitForEvent('framenavigated', (f) => f.parentFrame() !== null)
          await page
            .locator('iframe')
            .evaluate(
              (el, url) => (el.src = url),
              base + '/runtime/' + p.slug + '/' + c.version + '/index.html',
            )
          const frame = await nav
          await frame.waitForLoadState()
          await page.waitForTimeout(450)
          const before = await measure(frame, p.slug),
            first = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-before.png`),
            })
          let after
          if (p.slug === 'bulk-01m36km8w06j79670rtrkefmpw') {
            await page.waitForTimeout(2600)
            await page.mouse.move(width * 0.2, height * 0.3, { steps: 16 })
            await page.waitForTimeout(650)
            const left = await measure(frame, p.slug)
            await page.mouse.move(width * 0.8, height * 0.7, { steps: 16 })
            await page.waitForTimeout(650)
            after = await measure(frame, p.slug)
            expect(after.eye).toHaveLength(6)
            expect(after.eye[0].x - left.eye[0].x).toBeGreaterThan(20)
            expect(after.eye[0].y - left.eye[0].y).toBeGreaterThan(10)
            expect(after.ears[0].x - left.ears[0].x).toBeLessThan(-4)
            expect(after.innerFace.x - left.innerFace.x).toBeGreaterThan(5)
            expect(fits(after.scene, width, height)).toBe(true)
            row.input = { left }
            row.check =
              'Original female SVG character uses native two pointer positions to move actual eyes/eyebrows/face and counter-move ears/hair through separately official GSAP/CustomEase/CustomWiggle; original500px dizzy threshold is preserved.'
          } else {
            expect(before.dotsPixels).toBeGreaterThan(500)
            expect(before.brightPixels).toBe(0)
            for (let i = 0; i < 20; i++) {
              await page.mouse.move(
                width * (0.1 + (0.8 * i) / 19),
                height * (i % 2 ? 0.65 : 0.35),
                { steps: 2 },
              )
              await page.waitForTimeout(12)
            }
            after = await measure(frame, p.slug)
            expect(after.brightPixels).toBeGreaterThan(100)
            expect(after.canvasWidth).toBe(width)
            expect(after.canvasHeight).toBe(height)
            expect(after.backgroundLoaded).toBe(true)
            expect(
              Math.hypot(
                after.backgroundCircle.x - before.backgroundCircle.x,
                after.backgroundCircle.y - before.backgroundCircle.y,
              ),
            ).toBeGreaterThan(1)
            row.check =
              'Original two Canvas layers retain dot grid native-pointer bright/enlarged trail and real-frame fade/resize; actual background circle follows original SVG paths with official fixed MIT tween.js16.3.5 and independently authored circuit tile. Original detached-path cycle bounds corrected to paths.length.'
          }
          const afterPng = await page.screenshot({
            path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
          })
          await writeFile(
            path.join(output, p.slug + '-' + width + '-r' + run + '-after.png'),
            afterPng,
          )
          row.geometry = { before, after }
          if (p.slug === 'bulk-01m36km8w06j79670rtrkefmpw' && width === 1280) {
            await page.mouse.move(90, height * 0.5, { steps: 20 })
            await page.mouse.move(width - 90, height * 0.5)
            await page.waitForTimeout(200)
            const dizzy = await measure(frame, p.slug)
            expect(dizzy.dizzyIsPlaying).toBe(true)
            expect(Number(dizzy.dizzyOpacity)).toBeGreaterThan(0.2)
            expect(Number(dizzy.eyeOpacity)).toBe(0)
            row.input.dizzy = dizzy
            await page.waitForTimeout(6100)
            const reset = await measure(frame, p.slug)
            expect(reset.dizzyIsPlaying).toBe(false)
            expect(Number(reset.dizzyOpacity)).toBe(0)
            row.input.dizzyReset = reset
          }
          if (p.slug === 'bulk-01m36kpx1qspys4x9hyb9zzyxr') {
            await page.waitForTimeout(1400)
            const faded = await measure(frame, p.slug)
            expect(faded.brightPixels).toBe(0)
            await page.setViewportSize({ width: width - 20, height: height - 24 })
            await page.waitForTimeout(160)
            const resized = await measure(frame, p.slug)
            expect(resized.canvasWidth).toBe(width - 20)
            expect(resized.canvasHeight).toBe(height - 24)
            expect(resized.dotsPixels).toBeGreaterThan(500)
            await page.setViewportSize({ width, height })
            row.input = { faded, resized }
            if (width === 1280 && run === 1) {
              const cycle = []
              for (let i = 0; i < 14; i++) {
                await page.waitForTimeout(3700)
                cycle.push(await measure(frame, p.slug))
              }
              row.input.full51secondPathCycle = cycle
              expect(
                cycle.filter(
                  (x, i) =>
                    i &&
                    Math.hypot(
                      x.backgroundCircle.x - cycle[i - 1].backgroundCircle.x,
                      x.backgroundCircle.y - cycle[i - 1].backgroundCircle.y,
                    ) > 1,
                ).length,
              ).toBeGreaterThan(5)
              row.input.full51secondPathCycle = cycle
              console.log('51.8second noncommensurate background cycle observed')
            }
          }
          for (const m of [before, after]) {
            expect(m.documentWidth).toBeLessThanOrEqual(width + 1)
            expect(m.bodyWidth).toBeLessThanOrEqual(width + 1)
          }
          const a = PNG.sync.read(first),
            b = PNG.sync.read(afterPng),
            pixels =
              pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.1 }) /
              (a.width * a.height)
          expect(pixels).toBeGreaterThan(0.0005)
          expect(errors).toEqual([])
          expect(blockedRequests).toEqual([])
          expect(
            warnings.filter((x) =>
              /Invalid property|Missing plugin|GSAP target.*not found|not a valid/.test(x),
            ),
          ).toEqual([])
          row.firstCaptureSha256 = sha(first)
          row.afterCaptureSha256 = sha(afterPng)
          row.observation = { changedPixelFraction: pixels }
          row.overflow = false
          row.passed = true
        } catch (e) {
          row.failure = String(e)
          row.overflow = true
        }
        report.items.push(row)
        await page.close()
        console.log(p.title, width, run, row.passed, row.failure || '')
        await writeFile(
          path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V19_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 8 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V19_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
