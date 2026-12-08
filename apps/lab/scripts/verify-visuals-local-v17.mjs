/* global URL, console, document, process, innerWidth, innerHeight, getComputedStyle */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/local-visuals-v17-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V17_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/local-visuals-v17-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V17_BEHAVIOR.json'),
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
      const r = e.getBoundingClientRect()
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
    }
    return {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      viewport: { width: innerWidth, height: innerHeight },
      scene: rect(document.querySelector('.title')),
      feature: {
        write: [...document.querySelectorAll('.write .word')].map((e) => ({
          text: e.textContent,
          clip: getComputedStyle(e).clipPath,
          state: getComputedStyle(e).animationPlayState,
          rect: rect(e),
        })),
        laser: [...document.querySelectorAll('.laser .word')].map((e) => ({
          text: e.textContent,
          clip: getComputedStyle(e).clipPath,
          state: getComputedStyle(e).animationPlayState,
          rect: rect(e),
        })),
        laserAria: document.querySelector('.laser').getAttribute('aria-hidden'),
        laserFilter: getComputedStyle(document.querySelector('.laser')).filter,
        animations: document
          .querySelector('.title')
          .getAnimations({ subtree: true })
          .map((a) => ({ time: a.currentTime, state: a.playState, name: a.animationName })),
      },
    }
  })
const fits = (r, w, h) => r.x >= -1 && r.y >= -1 && r.right <= w + 1 && r.bottom <= h + 1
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
        if (saved && saved.geometry?.completed) {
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
          await page.waitForTimeout(450)
          const before = await measure(frame),
            first = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-before.png`),
            })
          await page.waitForTimeout(1600)
          const after = await measure(frame),
            afterPng = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
            })
          expect(after.feature.write.map((x) => x.text)).toEqual(['RETRO', 'LASER', 'WRITE'])
          expect(after.feature.laser.map((x) => x.text)).toEqual(['RETRO', 'LASER', 'WRITE'])
          expect(after.feature.laserAria).toBe('true')
          expect(after.feature.laserFilter).toContain('blur(4px)')
          expect(after.feature.write.some((x, i) => x.clip !== before.feature.write[i].clip)).toBe(
            true,
          )
          expect(after.feature.laser.some((x, i) => x.clip !== before.feature.laser[i].clip)).toBe(
            true,
          )
          expect(after.feature.animations.length).toBe(6)
          await frame.locator('.title').hover()
          await page.waitForTimeout(150)
          const frozen1 = await measure(frame),
            paused1 = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-paused1.png`),
            })
          await page.waitForTimeout(600)
          const frozen2 = await measure(frame),
            paused2 = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-paused2.png`),
            })
          expect(frozen1.feature.animations.every((a) => a.state === 'paused')).toBe(true)
          expect(frozen2.feature.animations.map((a) => a.time)).toEqual(
            frozen1.feature.animations.map((a) => a.time),
          )
          expect(sha(paused2)).toBe(sha(paused1))
          await page.mouse.move(0, 0)
          await page.waitForTimeout(350)
          const resumed = await measure(frame)
          expect(resumed.feature.animations.every((a) => a.state === 'running')).toBe(true)
          expect(resumed.feature.animations[0].time).toBeGreaterThan(
            frozen2.feature.animations[0].time + 150,
          )
          await expect
            .poll(
              async () =>
                (await measure(frame)).feature.write.every((word) => word.clip.includes('120%')),
              { timeout: 6000, intervals: [30] },
            )
            .toBe(true)
          const completed = await measure(frame)
          const completedPng = await page.screenshot({
            path: path.join(output, `${p.slug}-${width}-r${run}-completed.png`),
          })
          row.completedCaptureSha256 = sha(completedPng)
          for (const m of [before, after, frozen1, frozen2, resumed, completed]) {
            expect(fits(m.scene, width, height)).toBe(true)
            for (const word of [...m.feature.write, ...m.feature.laser])
              expect(fits(word.rect, width, height)).toBe(true)
            expect(m.documentWidth).toBeLessThanOrEqual(width + 1)
            expect(m.bodyWidth).toBeLessThanOrEqual(width + 1)
          }
          row.geometry = { before, after, frozen1, frozen2, resumed, completed }
          const a = PNG.sync.read(first),
            b = PNG.sync.read(afterPng),
            pixels =
              pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.1 }) /
              (a.width * a.height)
          expect(pixels).toBeGreaterThan(0.0005)
          expect(errors).toEqual([])
          expect(blockedRequests).toEqual([])
          row.firstCaptureSha256 = sha(first)
          row.afterCaptureSha256 = sha(afterPng)
          row.observation = {
            changedPixelFraction: pixels,
            pausedCaptures: { firstSha256: sha(paused1), secondSha256: sha(paused2), equal: true },
          }
          row.check =
            'Original RETRO/LASER/WRITE words and aria-hidden duplicate laser layer are split into actual word nodes; real clip paths and pixels change, trusted hover pauses all6 original CSS animations and exact PNGs stay identical for600ms, pointer leave resumes actual animation clocks.'
          row.overflow = false
          row.passed = true
        } catch (e) {
          row.failure = String(e)
          row.overflow = true
        }
        report.items.push(row)
        await page.close()
        console.log(width, run, row.passed, row.failure || '')
        await writeFile(
          path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V17_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 4 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V17_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
