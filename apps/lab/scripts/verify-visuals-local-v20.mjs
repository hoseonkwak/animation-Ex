/* global URL, console, document, process, getComputedStyle, DOMMatrixReadOnly */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/local-visuals-v20-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V20_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/local-visuals-v20-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V20_BEHAVIOR.json'),
      'utf8',
    ),
  ).items
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
const report = { checkedAt: new Date().toISOString(), complete: false, items: [] },
  browser = await chromium.launch()
const measure = async (frame) =>
  frame.evaluate(() => {
    const rect = (e) => {
      if (!e) return null
      const r = e.getBoundingClientRect()
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
    }
    const style = (e, pseudo) => {
      if (!e) return null
      const c = getComputedStyle(e, pseudo),
        m = new DOMMatrixReadOnly(c.transform === 'none' ? undefined : c.transform)
      return {
        opacity: Number(c.opacity),
        transform: c.transform,
        x: m.m41,
        y: m.m42,
        top: c.top,
        background: c.backgroundColor,
        rect: rect(e),
      }
    }
    return {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      figures: [...document.querySelectorAll('figure')].map((e) => ({
        className: e.className,
        controls: [...e.querySelectorAll('a')].map(rect),
        rect: rect(e),
        overflow: getComputedStyle(e).overflow,
        image: style(e.querySelector('img')),
        imageLoaded: e.querySelector('img').complete && e.querySelector('img').naturalWidth > 0,
        caption: style(e.querySelector('figcaption')),
        h2: style(e.querySelector('h2')),
        h3: style(e.querySelector('h3')),
        h5: style(e.querySelector('h5')),
        p: style(e.querySelector('p')),
        pseudoBefore: style(e, ':before'),
        pseudoAfter: style(e, ':after'),
        captionBefore: style(e.querySelector('figcaption'), ':before'),
        captionAfter: style(e.querySelector('figcaption'), ':after'),
        titleBefore: style(e.querySelector('.title'), ':before'),
        titleAfter: style(e.querySelector('.title'), ':after'),
      })),
    }
  })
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
              x.probeVersion === 'source-clip-v1' &&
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
          probeVersion: 'source-clip-v1',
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
          for (const el of await frame.locator('figure.hover').all()) {
            await el.hover()
            await page.mouse.move(2, 2)
            await page.waitForTimeout(800)
          }
          const before = await measure(frame),
            first = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-before.png`),
            })
          let after
          const interactions = []
          for (let i = 0; i < 3; i++) {
            const figure = frame.locator('figure').nth(i)
            await figure.hover()
            await page.waitForTimeout(950)
            const active = await measure(frame),
              a = active.figures[i],
              b = before.figures[i]
            expect(a.imageLoaded).toBe(true)
            expect(a.overflow).toBe('hidden')
            for (const control of a.controls) expect(fits(control, width, height)).toBe(true)
            expect(fits(a.rect, width, height)).toBe(true)
            const cls = p.featureContract.className
            if (cls === 'snip1368') {
              expect(Math.abs(b.h3.y)).toBeGreaterThan(10)
              expect(Math.abs(b.caption.y)).toBeGreaterThan(10)
              expect(a.h3.y).toBeCloseTo(0, 1)
              expect(a.caption.y).toBeCloseTo(0, 1)
              expect(fits(a.h3.rect, width, height)).toBe(true)
              expect(fits(a.caption.rect, width, height)).toBe(true)
            }
            if (cls === 'snip1425') {
              expect(b.caption.opacity).toBe(0)
              expect(a.caption.opacity).toBe(1)
              expect(a.pseudoAfter.opacity).toBeCloseTo(0.9, 2)
              expect(a.pseudoAfter.transform).not.toBe(b.pseudoAfter.transform)
              expect(fits(a.caption.rect, width, height)).toBe(true)
            }
            if (cls === 'snip1446') {
              expect(Number.parseFloat(b.pseudoBefore.top)).toBeGreaterThan(100)
              for (const lane of [a.pseudoBefore, a.pseudoAfter, a.captionBefore, a.captionAfter]) {
                expect(Number.parseFloat(lane.top)).toBeCloseTo(0, 1)
                expect(lane.opacity).toBeCloseTo(0.8, 2)
              }
              expect(a.h2.opacity).toBe(1)
              expect(a.p.opacity).toBeCloseTo(0.7, 2)
              expect(fits(a.p.rect, width, height)).toBe(true)
            }
            if (cls === 'snip1504') {
              expect(a.image.opacity).toBeCloseTo(0.1, 2)
              expect(a.h3.opacity).toBe(1)
              expect(a.h5.opacity).toBe(1)
              expect(a.h3.y).toBeCloseTo(0, 1)
              expect(a.h5.y).toBeCloseTo(0, 1)
            }
            if (cls === 'snip1563') {
              expect(a.h3.opacity).toBeCloseTo(0.9, 2)
              expect(a.p.opacity).toBeCloseTo(0.9, 2)
              expect(a.pseudoBefore.background).toBe('rgb(184, 18, 18)')
              expect(Math.abs(a.pseudoBefore.x - b.pseudoBefore.x)).toBeGreaterThan(50)
              expect(Math.abs(a.pseudoAfter.x - b.pseudoAfter.x)).toBeGreaterThan(50)
              expect(fits(a.p.rect, width, height)).toBe(true)
            }
            if (cls === 'snip1477') {
              expect(a.image.opacity).toBeCloseTo(0.35, 2)
              expect(a.caption.opacity).toBe(1)
              expect(Math.abs(b.titleBefore.x)).toBeGreaterThan(100)
              expect(a.titleBefore.x).toBeCloseTo(0, 1)
              expect(a.titleAfter.x).toBeCloseTo(0, 1)
            }
            if (i === 0) {
              after = active
              const png = await page.screenshot({
                path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
              })
              row._afterPng = png
            }
            await page.mouse.move(2, 2)
            await page.waitForTimeout(950)
            const reset = await measure(frame)
            const r = reset.figures[i]
            expect(r.className).not.toContain('hover')
            expect(r.caption.opacity).toBeCloseTo(b.caption.opacity, 2)
            expect(r.image.opacity).toBeCloseTo(b.image.opacity, 2)
            interactions.push({ index: i, active: a, reset: r })
          }
          row.interactions = interactions
          row.intentionalClipReview = {
            decision: 'source-defined-inactive-caption-and-pseudo-clipping',
            selector: 'figure.' + p.featureContract.className,
            sourceSignature: p.sourceSignature,
            version: c.version,
            artifactSha256,
            indexHtmlSha256: c.hashes.find((x) => x.path === '/index.html').sha256,
            originalHoverRules: p.featureContract.sourceHoverRules,
            before: before.figures,
            activeAndRestored: interactions,
            activeCaptionsAndControlsFit: true,
            scope:
              'Only original per-figure overflow:hidden; no page-level clipping added. Source caption/strips enter the figure on native hover; source click targets and captions fit while active.',
          }
          row.check =
            'Original ' +
            p.featureContract.className +
            ' source CSS preserved; native hover/leave of all3 sample cards verifies the specific original caption/pseudo-strip/rotation/line/image-opacity transitions and restored default state. Active caption bounds fit; inactive offscreen captions remain intentionally clipped by original figure overflow:hidden.'
          const afterPng = row._afterPng
          delete row._afterPng
          row.geometry = { before, after }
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V20_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 24 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V20_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
