/* global URL, console, document, process, getComputedStyle, gsap */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/local-visuals-v22-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V22_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/local-visuals-v22-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V22_BEHAVIOR.json'),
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
      images: [...document.images].map((e) => ({
        loaded: e.complete && e.naturalWidth > 0,
        rect: rect(e),
      })),
    }
    if (s === 'bulk-01m36kehg97trpqf3d2qj3dvja') {
      const clip = document.querySelector('.clip-path'),
        image = document.querySelector('.img.-clip')
      return {
        ...c,
        base: rect(document.querySelector('.img.-base')),
        opacity: Number(getComputedStyle(image).opacity),
        clipRule: getComputedStyle(image).clipPath,
        transform: getComputedStyle(clip).transform,
        path: document.querySelector('#svg path').getAttribute('d'),
        length: document.querySelector('#svg path').getTotalLength(),
      }
    }
    const pointer = document.querySelector('.pointer'),
      log = document.querySelector('.screen-log')
    return {
      ...c,
      pointer: rect(pointer),
      log: rect(log),
      logText: log.innerText,
      x: Number(gsap.getProperty(pointer, 'xPercent')),
      y: Number(gsap.getProperty(pointer, 'yPercent')),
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
          if (p.slug === 'bulk-01m36kehg97trpqf3d2qj3dvja') {
            const r = before.base
            await page.mouse.move(r.x + r.width * 0.25, r.y + r.height * 0.4, { steps: 10 })
            await page.waitForTimeout(330)
            const left = await measure(frame, p.slug)
            await page.mouse.move(r.x + r.width * 0.75, r.y + r.height * 0.65, { steps: 10 })
            await page.waitForTimeout(330)
            after = await measure(frame, p.slug)
            expect(before.opacity).toBe(0)
            expect(after.opacity).toBe(1)
            expect(after.transform).not.toBe(left.transform)
            expect(after.path).not.toBe(left.path)
            expect(Math.abs(after.length - left.length)).toBeGreaterThan(0.1)
            expect(after.clipRule).toContain('clip-path')
            expect(fits(after.base, width, height)).toBe(true)
            row.input = { left }
            row.check =
              'Original two-image SVG clip-path reveal uses native pointer at two image positions; actual clipping translate, visible opacity and continuously morphing four-path geometry change through official MorphSVG3.15 with original500ms/4paths and callbacks. Native leave hides reveal. Original stray quote fixed, original images replaced by two distinct CC0 samples.'
          } else {
            await page.mouse.move(width * 0.2, height * 0.3, { steps: 12 })
            await page.waitForTimeout(650)
            const left = await measure(frame, p.slug)
            await page.mouse.move(width * 0.8, height * 0.7, { steps: 12 })
            await page.waitForTimeout(650)
            after = await measure(frame, p.slug)
            expect(left.x).toBeCloseTo(-30, 1)
            expect(left.y).toBeCloseTo((100 * Math.floor(height * 0.3)) / height - 50, 1)
            expect(after.x).toBeCloseTo(30, 1)
            expect(after.y).toBeCloseTo((100 * Math.floor(height * 0.7)) / height - 50, 1)
            expect(after.logText).toBe('transform: translate(30%, 20%)')
            expect(after.pointer.x - left.pointer.x).toBeCloseTo(60, 0)
            expect(after.pointer.y - left.pointer.y).toBeCloseTo(40, 0)
            expect(fits(after.pointer, width, height)).toBe(true)
            expect(fits(after.log, width, height)).toBe(true)
            row.input = { left }
            row.check =
              'Original viewport mapping/ticker moves actual pointer -30/-20 to30/20percent under two native positions; actual60��40px displacement and exact rendered transform log verified with official GSAP3.15 and own sample arrow.'
          }
          const afterPng = await page.screenshot({
            path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
          })
          row.geometry = { before, after }
          expect(after.images.every((x) => x.loaded)).toBe(true)
          if (p.slug === 'bulk-01m36kehg97trpqf3d2qj3dvja') {
            await page.mouse.move(2, 2)
            await page.waitForTimeout(300)
            const reset = await measure(frame, p.slug)
            expect(reset.opacity).toBe(0)
            row.input.reset = reset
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V22_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 8 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V22_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
