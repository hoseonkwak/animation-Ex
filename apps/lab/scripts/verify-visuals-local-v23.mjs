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
  stage = path.join(root, '.wrangler/local-visuals-v23-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V23_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/local-visuals-v23-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V23_BEHAVIOR.json'),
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
    if (s === 'bulk-01m7a6v7bas84dgg7p5vsm328x')
      return {
        ...c,
        table: rect(document.querySelector('.table')),
        columns: [...document.querySelectorAll('.column')].map((e) => ({
          header: e.querySelector('.columnHeader').textContent.trim(),
          cells: [...e.querySelectorAll('.columnCell')].map((e) => e.textContent.trim()),
          rect: rect(e),
        })),
      }
    const style = (e) => ({
      transform: getComputedStyle(e).transform,
      rect: rect(e),
      animations: e
        .getAnimations()
        .map((a) => ({ name: a.animationName, time: a.currentTime, state: a.playState })),
    })
    return {
      ...c,
      text: document.querySelector('.one-k').textContent,
      chars: [...document.querySelectorAll('.one-k .char')].map((e) => ({
        char: e.dataset.char,
        ...style(e),
      })),
      avatars: [...document.querySelectorAll('.avatar')].map(style),
      dancers: [...document.querySelectorAll('.avatar-container')].map(style),
      credit: document.querySelector('[data-keyframers-credit]').getAttribute('href'),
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
          if (p.slug === 'bulk-01m7a6v7bas84dgg7p5vsm328x') {
            const headers = frame.locator('.columnHeader')
            await headers.nth(0).dragTo(headers.nth(2), { targetPosition: { x: 60, y: 10 } })
            await page.waitForTimeout(450)
            after = await measure(frame, p.slug)
            expect(after.columns.map((x) => x.header)).toEqual(['column 1', 'column 2', 'column 0'])
            for (const column of after.columns) {
              const number = column.header.at(-1)
              expect(column.cells).toEqual(
                Array.from({ length: 6 }, (_, i) => 'c' + number + ' r' + i),
              )
              expect(fits(column.rect, width, height)).toBe(true)
            }
            expect(fits(after.table, width, height)).toBe(true)
            row.check =
              'Original Sortable table3columns��6rows preserved; native blue-header drag moves column0 after2, with all six original cell values traveling together; native reverse drag restores original order using official fixed MIT Sortable1.15.6.'
          } else {
            await page.waitForTimeout(2050)
            after = await measure(frame, p.slug)
            expect(after.chars.map((x) => x.char).join('')).toBe('1,100')
            expect(after.chars).toHaveLength(5)
            expect(
              after.chars.filter((x, i) => x.transform !== before.chars[i].transform).length,
            ).toBeGreaterThan(3)
            expect(after.avatars).toHaveLength(2)
            expect(after.avatars.some((x, i) => x.transform !== before.avatars[i].transform)).toBe(
              true,
            )
            expect(
              after.avatars.every((x) =>
                x.animations.some((a) => a.name === 'do-a-flip' && a.state === 'running'),
              ),
            ).toBe(true)
            for (const x of after.chars) expect(fits(x.rect, width, height)).toBe(true)
            for (const x of after.avatars) expect(fits(x.rect, width, height)).toBe(true)
            expect(after.credit).toBe('https://keyframe.rs')
            row.check =
              'Original1,100 text produces five actual Splitting chars with staggered dance transforms and original two SVG avatars dance/flip on real clock. Official MIT Splitting1.0.5 local; original invalid CSS timing token corrected so declared14second avatar flip runs; creator credit retained.'
          }
          const afterPng = await page.screenshot({
            path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
          })
          row.geometry = { before, after }
          if (p.slug === 'bulk-01m7a6v7bas84dgg7p5vsm328x') {
            await frame
              .locator('.columnHeader')
              .nth(2)
              .dragTo(frame.locator('.columnHeader').nth(0), { targetPosition: { x: 2, y: 10 } })
            await page.waitForTimeout(450)
            const reset = await measure(frame, p.slug)
            expect(reset.columns.map((x) => x.header)).toEqual(['column 0', 'column 1', 'column 2'])
            row.input = { reset }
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V23_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 8 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V23_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
