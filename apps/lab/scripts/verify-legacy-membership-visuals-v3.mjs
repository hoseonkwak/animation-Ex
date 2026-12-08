/* global URL, console, document, process, getComputedStyle, gsap, tlHappy, tlCool, tlCrazy, tlSexy, seqTl */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/legacy-membership-visuals-v3-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V3_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/legacy-membership-visuals-v3-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V3_BEHAVIOR.json'),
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
      scene: rect(document.querySelector('svg')),
    }
    if (s === 'bulk-01m36mjd9dp7xzqz3qsnh5r29e')
      return {
        ...c,
        buttons: [...document.querySelectorAll('.buttons button')].map(rect),
        display: Object.fromEntries(
          ['mouth-happy', 'mouth-cool', 'mouth-crazy', 'mouth-sexy'].map((id) => [
            id,
            getComputedStyle(document.getElementById(id)).display,
          ]),
        ),
        timelines: [tlHappy, tlCool, tlCrazy, tlSexy].map((t) => ({
          paused: t.paused(),
          time: t.time(),
        })),
        head: document.getElementById('head').getAttribute('transform'),
        stem: document.getElementById('tige').getAttribute('d'),
      }
    const curve = document.querySelector('.myPath'),
      len = curve.getTotalLength(),
      samples = Array.from({ length: 501 }, (_, i) => {
        const p = curve.getPointAtLength((len * i) / 500)
        return { x: p.x, y: p.y }
      })
    return {
      ...c,
      sequenceTime: seqTl.time(),
      glyphs: [...document.querySelectorAll('.work text,.hard text')].map((e) => {
        const x = Number(gsap.getProperty(e, 'x')),
          y = Number(gsap.getProperty(e, 'y'))
        return {
          letter: e.textContent,
          x,
          y,
          rotation: gsap.getProperty(e, 'rotation'),
          rect: rect(e),
          pathDistance: Math.min(...samples.map((p) => Math.hypot(x - p.x, y - p.y))),
        }
      }),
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
          let after, selectedAfterPng
          if (p.slug === 'bulk-01m36mjd9dp7xzqz3qsnh5r29e') {
            const moods = []
            for (const [mood, index] of [
              ['cool', 1],
              ['crazy', 2],
              ['sexy', 3],
              ['happy', 0],
            ]) {
              await frame.locator('#btn-' + mood).click()
              await page.waitForTimeout(550)
              const a = await measure(frame, p.slug)
              await page.waitForTimeout(230)
              const b = await measure(frame, p.slug)
              expect(a.timelines[index].paused).toBe(false)
              expect(a.timelines.filter((_, i) => i !== index).every((t) => t.paused)).toBe(true)
              expect(a.display['mouth-' + mood]).not.toBe('none')
              expect(JSON.stringify([a.head, a.stem])).not.toBe(JSON.stringify([b.head, b.stem]))
              for (const r of a.buttons) expect(fits(r, width, height)).toBe(true)
              expect(fits(a.scene, width, height)).toBe(true)
              const png = await page.screenshot({
                path: path.join(output, p.slug + '-' + width + '-r' + run + '-' + mood + '.png'),
              })
              if (mood === 'cool') {
                selectedAfterPng = png
                after = b
              }
              moods.push({ mood, before: a, after: b, captureSha256: sha(png) })
            }
            row.moods = moods
            row.check =
              'Whole restricted assets excluded; native four flower mood buttons select original SVG facial states and animate head/stem while other timelines pause; all controls fit.'
          } else {
            await page.waitForTimeout(1350)
            after = await measure(frame, p.slug)
            expect(after.glyphs).toHaveLength(8)
            expect(after.sequenceTime).not.toBe(before.sequenceTime)
            expect(
              after.glyphs.filter(
                (g, i) => Math.hypot(g.x - before.glyphs[i].x, g.y - before.glyphs[i].y) > 1,
              ).length,
            ).toBeGreaterThan(5)
            for (const g of after.glyphs) {
              expect(g.pathDistance).toBeLessThan(3)
              expect(fits(g.rect, width, height)).toBe(true)
            }
            expect(fits(after.scene, width, height)).toBe(true)
            row.check =
              'Whole restricted assets excluded; eight original WORK/HARD SVG glyphs move and rotate along unchanged closed cubic path with current MotionPath; actual positions remain within3px of native SVG curve samples.'
          }
          const afterPng =
            selectedAfterPng ||
            (await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
            }))
          await writeFile(
            path.join(output, p.slug + '-' + width + '-r' + run + '-after.png'),
            afterPng,
          )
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V3_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 8 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V3_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
