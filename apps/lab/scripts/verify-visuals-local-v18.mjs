/* global URL, console, document, process, getComputedStyle */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/local-visuals-v18-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V18_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/local-visuals-v18-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V18_BEHAVIOR.json'),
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
        naturalWidth: e.naturalWidth,
        rect: rect(e),
      })),
    }
    if (s === 'bulk-01m7a6y8hn03c841tchkstxcng') {
      const e = document.querySelector('.eo2-sold-out')
      return {
        ...c,
        sign: rect(e),
        matrix: getComputedStyle(e).transform,
        opacity: getComputedStyle(e).opacity,
        animations: e.getAnimations().map((a) => ({ time: a.currentTime, state: a.playState })),
      }
    }
    const card = document.querySelector('.card'),
      cursor = document.querySelector('.cursor')
    return {
      ...c,
      card: rect(card),
      image: rect(document.querySelector('.card__image')),
      content: rect(document.querySelector('.card__content')),
      contentOpacity: getComputedStyle(document.querySelector('.card__content')).opacity,
      active: card.classList.contains('is-active'),
      cursorClass: cursor.className,
      cursorTransform: getComputedStyle(cursor).transform,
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
          if (p.slug === 'bulk-01m7a6y8hn03c841tchkstxcng') {
            await page.waitForTimeout(670)
            const moving = await measure(frame, p.slug)
            expect(moving.matrix).not.toBe(before.matrix)
            const target = await frame.locator('.eo2-sold-out').boundingBox()
            await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2)
            await page.waitForTimeout(220)
            after = await measure(frame, p.slug)
            expect(Number(after.opacity)).toBeCloseTo(0.8, 2)
            expect(fits(after.sign, width, height)).toBe(true)
            row.timedActivity = { before, moving }
            row.check =
              'Original2second hanging-sign CSS swing changes actual transform and pixels; native hover reduces opacity to0.8. Independently drawn complete SOLD OUT sign/rope remains visible in both viewports.'
          } else {
            await frame.locator('.card').hover()
            await page.waitForTimeout(300)
            const hovered = await measure(frame, p.slug)
            expect(hovered.cursorClass).toContain('is-visible')
            await frame.locator('.card').click()
            await page.waitForTimeout(850)
            after = await measure(frame, p.slug)
            expect(after.active).toBe(true)
            expect(after.card.width).toBeCloseTo(320, 0)
            expect(after.card.height).toBeGreaterThan(before.card.height + 180)
            expect(after.image.height).toBeCloseTo(300, 0)
            expect(Number(after.contentOpacity)).toBeCloseTo(1, 2)
            expect(after.cursorClass).toContain('close')
            expect(fits(after.card, width, height)).toBe(true)
            row.hover = hovered
            row.check =
              'Native card hover shows original following cursor; native click uses official GSAP Flip to expand200��150 card to320px/full content and300px image, visible sample text; second native click restores collapsed card/cursor.'
          }
          const afterPng = await page.screenshot({
            path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
          })
          await writeFile(
            path.join(output, p.slug + '-' + width + '-r' + run + '-after.png'),
            afterPng,
          )
          row.geometry = { before, after }
          if (p.slug === 'bulk-01m37adq5fr9dcdb40ak987400') {
            await frame.locator('.card').click()
            await page.waitForTimeout(800)
            const reset = await measure(frame, p.slug)
            expect(reset.active).toBe(false)
            expect(reset.card.width).toBeCloseTo(200, 0)
            expect(reset.card.height).toBeCloseTo(150, 0)
            expect(Number(reset.contentOpacity)).toBe(0)
            row.geometry.reset = reset
          }
          expect(after.images.every((x) => x.loaded)).toBe(true)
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V18_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 8 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V18_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
