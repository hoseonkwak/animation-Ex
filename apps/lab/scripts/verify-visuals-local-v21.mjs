/* global URL, console, document, process, getComputedStyle, window, Tone, gain, synth */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/local-visuals-v21-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V21_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/local-visuals-v21-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V21_BEHAVIOR.json'),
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
    const style = (e) => ({
      matrix: getComputedStyle(e).transform,
      ry: e.getAttribute('ry'),
      rect: rect(e),
    })
    let rms = null
    if (window.__pandaMeter) {
      const v = new Float32Array(window.__pandaMeter.fftSize)
      window.__pandaMeter.getFloatTimeDomainData(v)
      rms = Math.sqrt(v.reduce((a, x) => a + x * x, 0) / v.length)
    }
    return {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      scene: rect(document.querySelector('.container')),
      panda: rect(document.querySelector('.panda')),
      idle: document.querySelector('.panda').classList.contains('idle'),
      eyes: [...document.querySelectorAll('.eye')].map(style),
      ears: [...document.querySelectorAll('.ear')].map(style),
      mouth: style(document.querySelector('.mouth')),
      audio: {
        contextState: Tone.context.state,
        clockSource: Tone.context.clockSource,
        frequency: synth.frequency.value,
        rms,
      },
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
              x.probeVersion === 'audio-sounding-frame-v2' &&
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
          probeVersion: 'audio-sounding-frame-v2',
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
          const before = await measure(frame),
            first = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-before.png`),
            })
          await page.mouse.move(width * 0.2, height * 0.3, { steps: 12 })
          await page.waitForTimeout(100)
          const left = await measure(frame)
          await page.mouse.move(width * 0.8, height * 0.7, { steps: 12 })
          await page.waitForTimeout(100)
          const moved = await measure(frame)
          expect(moved.idle).toBe(false)
          expect(moved.eyes).toHaveLength(2)
          expect(moved.eyes[0].matrix).not.toBe(left.eyes[0].matrix)
          expect(moved.ears[0].matrix).not.toBe(left.ears[0].matrix)
          expect(fits(moved.scene, width, height)).toBe(true)
          expect(fits(moved.panda, width, height)).toBe(true)
          await frame.evaluate(() => {
            window.__pandaMeter = Tone.context.rawContext.createAnalyser()
            window.__pandaMeter.fftSize = 1024
            gain.connect(window.__pandaMeter)
          })
          const targets = await frame.evaluate(() => {
            const r = document.querySelector('.container').getBoundingClientRect(),
              found = []
            for (let i = 0; i < 16; i++) {
              const angle = (i * Math.PI) / 8 + 0.07,
                x = r.x + r.width / 2 + Math.cos(angle) * r.width * 0.44,
                y = r.y + r.height / 2 + Math.sin(angle) * r.height * 0.44,
                e = document.elementFromPoint(x, y)
              if (e?.classList.contains('key') && !found.some((t) => t.note === e.dataset.note))
                found.push({
                  x,
                  y,
                  note: e.dataset.note,
                  frequency: Tone.Frequency(e.dataset.note).toFrequency(),
                })
            }
            return found
          })
          expect(targets.length).toBeGreaterThan(5)
          const played = []
          let after, selectedPng
          for (const target of [targets[0], targets[3]]) {
            await page.mouse.click(target.x, target.y)
            await page.waitForTimeout(140)
            const sounding = await measure(frame)
            expect(sounding.mouth.ry).toBe('10')
            expect(sounding.audio.contextState).toBe('running')
            expect(sounding.audio.frequency).toBeCloseTo(target.frequency, 0)
            expect(sounding.audio.rms).toBeGreaterThan(0.0001)
            expect(sounding.audio.clockSource).toBe('timeout')
            if (!after) {
              after = sounding
              selectedPng = await page.screenshot({
                path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
              })
            }
            await page.waitForTimeout(340)
            const stopped = await measure(frame)
            expect(stopped.mouth.ry).toBe('3')
            played.push({ target, sounding, stopped })
          }
          row.input = { left, moved, targets, played }
          row.check =
            'Original singing panda SVG eye/ear/face follows two native pointer positions; native clicks on two actual visible color wedges produce correct original notes in running WebAudio graph with measured nonzero analyser RMS, mouth opens then resets. Official Tone13.3.11 retains MIT and only default clockSource uses supported timeout without Worker/CSP relaxation.'
          const afterPng = selectedPng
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V21_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 4 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V21_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
