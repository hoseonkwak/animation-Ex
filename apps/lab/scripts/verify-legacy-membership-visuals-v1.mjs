/* global URL, console, document, process, innerWidth, innerHeight, getComputedStyle, app, morph */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/legacy-membership-visuals-v1-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V1_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/legacy-membership-visuals-v1-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V1_BEHAVIOR.json'),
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
        display: c.display,
      }
    }
    const common = {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      viewport: { width: innerWidth, height: innerHeight },
      scene: rect(document.querySelector('svg')),
      pathCount: document.querySelectorAll('svg path').length,
    }
    if (s === 'bulk-01m36mjca23wk22ta8b754wfep')
      return {
        ...common,
        feature: {
          candle: rect(document.querySelector('#candle')),
          flame: rect(document.querySelector('#flameGroup')),
          flameEllipses: [...document.querySelectorAll('#flameGroup ellipse')].map(rect),
          shadow: rect(document.querySelector('#shadow')),
          eyes: rect(document.querySelector('#eyes')),
        },
      }
    if (s === 'bulk-01m48w76n593vk6w0cgn6b0rk3')
      return {
        ...common,
        feature: {
          time: app.timeline.time(),
          paths: ['B', 'L', 'O', 'A', 'T'].map((id) => {
            const e = document.getElementById(id)
            return { id, d: e.getAttribute('d'), length: e.getTotalLength(), rect: rect(e) }
          }),
          duplicateB: document.querySelectorAll('#B').length,
        },
      }
    const shape = document.querySelector('#state1')
    return {
      ...common,
      scene: rect(document.querySelector('.black')),
      feature: {
        menu: rect(document.querySelector('#menu')),
        menuClass: document.querySelector('#menu').className,
        path: shape.getAttribute('d'),
        pathLength: shape.getTotalLength(),
        linegroup: rect(document.querySelector('#linegroup')),
        progress: morph.progress(),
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
          expect(c.origins).toEqual([])
          for (const f of c.hashes) {
            expect(
              p.legacyMembershipRemediation.restrictedAssetsWhollyExcluded.some(
                (x) => x.sha256 === f.sha256,
              ),
            ).toBe(false)
            if (/\.(?:js|html)$/.test(f.path)) {
              const text = await readFile(
                path.join(stage, 'runtime', p.slug, c.version, f.path),
                'utf8',
              )
              expect(
                /is a Club GreenSock membership benefit|only for trial use on codepen|DO NOT DEPLOY THIS FILE|This is a trial version that only works locally/i.test(
                  text,
                ),
              ).toBe(false)
            }
          }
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
          await page.waitForTimeout(350)
          const before = await measure(frame, p.slug),
            first = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-before.png`),
            })
          if (p.slug === 'bulk-01m7a75nbe953fsyepaapksksq') {
            await frame.locator('#menu').click()
            await page.waitForTimeout(700)
          } else await page.waitForTimeout(1400)
          const after = await measure(frame, p.slug),
            afterPng = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
            })
          row.geometry = { before, after }
          if (p.slug === 'bulk-01m36mjca23wk22ta8b754wfep') {
            expect(after.feature.flameEllipses.length).toBeGreaterThan(2)
            expect(JSON.stringify(after.feature.flameEllipses)).not.toBe(
              JSON.stringify(before.feature.flameEllipses),
            )
            expect(after.pathCount).toBeGreaterThan(3)
            expect(fits(after.scene, width, height)).toBe(true)
          } else if (p.slug === 'bulk-01m48w76n593vk6w0cgn6b0rk3') {
            expect(after.feature.duplicateB).toBe(1)
            expect(after.feature.paths.length).toBe(5)
            expect(after.feature.paths.every((x, i) => x.d !== before.feature.paths[i].d)).toBe(
              true,
            )
            expect(
              after.feature.paths.filter(
                (x, i) => Math.abs(x.length - before.feature.paths[i].length) > 2,
              ).length,
            ).toBeGreaterThan(2)
            expect(after.feature.time).toBeGreaterThan(before.feature.time)
            const ink = (b) => {
              let count = 0
              for (let i = 0; i < b.data.length; i += 4)
                if (b.data[i] > 210 && b.data[i + 1] > 150 && b.data[i + 2] < 140) count++
              return count
            }
            const originalInk = ink(PNG.sync.read(first)),
              morphedInk = ink(PNG.sync.read(afterPng))
            expect(morphedInk).toBeGreaterThan(originalInk * 1.05)
            row.geometry.typographicInk = { before: originalInk, after: morphedInk }
            expect(fits(after.scene, width, height)).toBe(true)
            for (const path of after.feature.paths)
              expect(fits(path.rect, width, height)).toBe(true)
          } else {
            expect(after.feature.menuClass).toContain('open')
            expect(after.feature.linegroup.display).not.toBe('none')
            expect(after.feature.linegroup.opacity).toBe('1')
            expect(after.feature.progress).toBe(1)
            expect(after.feature.pathLength).toBeGreaterThan(before.feature.pathLength * 2)
            expect(fits(after.scene, width, height)).toBe(true)
            expect(fits(after.feature.linegroup, width, height)).toBe(true)
            await frame.locator('#linegroup path').first().click()
            await page.waitForTimeout(450)
            const reset = await measure(frame, p.slug)
            expect(reset.feature.menuClass).not.toContain('open')
            expect(reset.feature.linegroup.display).toBe('none')
            expect(reset.feature.progress).toBeCloseTo(0, 4)
            expect(reset.feature.pathLength).toBeCloseTo(before.feature.pathLength, 0)
            row.geometry.reset = reset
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
          row.check =
            p.slug === 'bulk-01m36mjca23wk22ta8b754wfep'
              ? 'Legacy restricted assets wholly excluded; actual original candle/flame ellipses/shadow geometry and pixels animate with separately official GSAP/DrawSVG/Physics2D.'
              : p.slug === 'bulk-01m48w76n593vk6w0cgn6b0rk3'
                ? 'Legacy restricted MorphSVG wholly excluded; all5 original BLOAT glyph paths morph, actual path lengths and yellow glyph ink area change through separately official MorphSVG; duplicate identical B is removed.'
                : 'Legacy restricted MorphSVG wholly excluded; native menu click expands actual SVG path and reveals modal lines, native close restores initial shape/class/hidden content using separately official GSAP/MorphSVG.'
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V1_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 12 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V1_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
