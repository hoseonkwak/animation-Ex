/* global URL, console, document, process, getComputedStyle, innerWidth, innerHeight */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/local-visuals-v14-stage'),
  cat = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
let base
const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
  '.woff2': 'font/woff2',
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V14_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/local-visuals-v14-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V14_BEHAVIOR.json'),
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
      if (!e) return null
      const r = e.getBoundingClientRect(),
        c = getComputedStyle(e)
      return {
        x: r.x,
        y: r.y,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
        transform: c.transform,
        opacity: c.opacity,
      }
    }
    const common = {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      viewport: { width: innerWidth, height: innerHeight },
      fonts: [...document.fonts].map((f) => ({
        family: f.family,
        status: f.status,
        weight: f.weight,
        stretch: f.stretch,
      })),
    }
    if (s === 'bulk-01m7a6ppf8fbb0cb1g0hdrk4d9') {
      const link = document.querySelector('section a')
      return {
        ...common,
        scene: rect(document.querySelector('section')),
        feature: {
          link: rect(link),
          fontFamily: getComputedStyle(link).fontFamily,
          chars: [...link.querySelectorAll('.c2')].map((e) => ({
            text: e.textContent,
            weight: getComputedStyle(e).fontVariationSettings,
            ...rect(e),
          })),
        },
      }
    }
    return {
      ...common,
      scene: rect(document.querySelector('.frame')),
      feature: {
        frame: rect(document.querySelector('.frame')),
        background: rect(document.querySelector('.etc')),
        perspective: getComputedStyle(document.querySelector('.container')).perspective,
        lines: [...document.querySelectorAll('.txt')].map((e) => ({
          weight: getComputedStyle(e).fontWeight,
          stretch: getComputedStyle(e).fontStretch,
          ...rect(e),
        })),
      },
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
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text())
          if (m.type() === 'warning') warnings.push(m.text())
        })
        page.on('pageerror', (e) => errors.push(String(e)))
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
          await frame.evaluate(() => document.fonts.ready)
          await page.waitForTimeout(450)
          const before = await measure(frame, p.slug),
            first = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-before.png`),
            })
          if (p.slug === 'bulk-01m7a6ppf8fbb0cb1g0hdrk4d9') {
            await frame.locator('section a').first().locator('.c2').first().hover()
            await page.waitForTimeout(1500)
          } else await page.waitForTimeout(850)
          const after = await measure(frame, p.slug),
            afterPng = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
            })
          row.geometry = { before, after }
          expect(after.fonts.some((f) => f.status === 'loaded')).toBe(true)
          if (p.slug === 'bulk-01m7a6ppf8fbb0cb1g0hdrk4d9') {
            expect(after.feature.chars.length).toBeGreaterThan(4)
            expect(after.feature.chars.every((x) => x.weight.includes('750'))).toBe(true)
            expect(before.feature.chars.every((x) => x.weight.includes('100'))).toBe(true)
            expect(fits(after.feature.link, width, height)).toBe(true)
            await page.mouse.move(0, 0)
            await expect
              .poll(
                async () =>
                  (await measure(frame, p.slug)).feature.chars.every((x) =>
                    x.weight.includes('100'),
                  ),
                { timeout: 5000, intervals: [60] },
              )
              .toBe(true)
            const reset = await measure(frame, p.slug)
            row.geometry.reset = reset
          } else {
            expect(after.feature.lines.length).toBe(10)
            expect(after.feature.perspective).not.toBe(before.feature.perspective)
            expect(JSON.stringify(after.feature.lines.map((x) => [x.weight, x.stretch]))).not.toBe(
              JSON.stringify(before.feature.lines.map((x) => [x.weight, x.stretch])),
            )
            expect(fits(after.feature.frame, width, height)).toBe(true)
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
          expect(pixels).toBeGreaterThan(0.0001)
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
          row.check =
            p.slug === 'bulk-01m7a6ppf8fbb0cb1g0hdrk4d9'
              ? 'Original SplitText per-character hover delay drives actual variable-font wght100→750→100; an unchanged OFL Anybody font is locally loaded, native hover/leave and glyph pixels change, and the active link fits.'
              : 'Original10-line 3D variable type wave changes actual font weight/stretch and perspective; unchanged OFL Anybody font is locally loaded with declared50–150% width mapping, actual glyph pixels change and active frame fits.'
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V14_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 8 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V14_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
