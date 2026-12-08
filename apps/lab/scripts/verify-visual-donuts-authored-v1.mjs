/* global URL, console, document, process, window */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/visual-donuts-authored-v1-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_VISUAL_DONUTS_AUTHORED_V1_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/visual-donuts-authored-v1-evidence')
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
const report = { checkedAt: new Date().toISOString(), complete: false, items: [] },
  browser = await chromium.launch()
const measure = async (frame) =>
  frame.evaluate(() => {
    const rect = (e) => {
      const r = e.getBoundingClientRect()
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
    }
    const canvas = document.querySelector('canvas'),
      gl = canvas.getContext('webgl2'),
      program = gl.getParameter(gl.CURRENT_PROGRAM),
      uniform = (name) => {
        const value = gl.getUniform(program, gl.getUniformLocation(program, name))
        return typeof value === 'number' ? value : Array.from(value)
      }
    const pixelBuffer = new Uint8Array(canvas.width * canvas.height * 4)
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixelBuffer)
    let minX = canvas.width,
      minY = canvas.height,
      maxX = -1,
      maxY = -1,
      count = 0
    for (let y = 0; y < canvas.height; y++)
      for (let x = 0; x < canvas.width; x++) {
        const i = (y * canvas.width + x) * 4,
          r = pixelBuffer[i],
          g = pixelBuffer[i + 1],
          b = pixelBuffer[i + 2],
          hi = Math.max(r, g, b),
          lo = Math.min(r, g, b)
        if (hi > 50 && hi - lo > 35) {
          count++
          minX = Math.min(minX, x)
          maxX = Math.max(maxX, x)
          minY = Math.min(minY, y)
          maxY = Math.max(maxY, y)
        }
      }
    const foreground = {
      count,
      x: minX,
      y: canvas.height - 1 - maxY,
      right: maxX + 1,
      bottom: canvas.height - minY,
    }
    return {
      foreground,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      scene: rect(canvas),
      controls: [...document.querySelectorAll('button')].map(rect),
      feature: window.motionLabRings.inspect(),
      webgl: {
        lost: gl.isContextLost(),
        linked: gl.getProgramParameter(program, gl.LINK_STATUS),
        compiled: gl
          .getAttachedShaders(program)
          .every((s) => gl.getShaderParameter(s, gl.COMPILE_STATUS)),
        error: gl.getError(),
        phase: uniform('phase'),
        viewAngle: uniform('viewAngle'),
        palette: uniform('palette'),
        resolution: uniform('resolution'),
      },
      image: canvas.toDataURL(),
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
          page = await browser.newPage({ viewport: { width, height } }),
          errors = [],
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
            }),
            hit = await frame.locator('canvas').boundingBox()
          await page.mouse.move(hit.x + hit.width * 0.35, hit.y + hit.height * 0.45)
          await page.mouse.down()
          await page.mouse.move(hit.x + hit.width * 0.65, hit.y + hit.height * 0.6, { steps: 5 })
          await page.mouse.up()
          await page.waitForTimeout(650)
          const after = await measure(frame),
            afterPng = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
            })
          expect(after.feature.phase).toBeGreaterThan(before.feature.phase)
          expect(after.feature.frameCount).toBeGreaterThan(before.feature.frameCount)
          expect(after.feature.yaw).toBeGreaterThan(before.feature.yaw + 0.5)
          expect(after.feature.pitch).toBeGreaterThan(before.feature.pitch + 0.2)
          expect(after.feature.dragging).toBe(false)
          expect(after.image).not.toBe(before.image)
          await frame.locator('#pause').click()
          await page.waitForTimeout(200)
          const frozen1 = await measure(frame)
          await page.waitForTimeout(600)
          const frozen2 = await measure(frame)
          expect(frozen1.feature.paused).toBe(true)
          expect(frozen2.image).toBe(frozen1.image)
          expect(frozen2.feature.phase).toBe(frozen1.feature.phase)
          expect(frozen2.feature.frameCount).toBe(frozen1.feature.frameCount)
          await frame.locator('#colors').click()
          await expect
            .poll(async () => (await measure(frame)).webgl.palette, {
              timeout: 5000,
              intervals: [60],
            })
            .toBe(1)
          const recolored = await measure(frame)
          expect(recolored.feature.palette).toBe(1)
          expect(recolored.image).not.toBe(frozen2.image)
          expect(recolored.feature.phase).toBe(frozen2.feature.phase)
          await frame.locator('#pause').click()
          await page.waitForTimeout(400)
          const resumed = await measure(frame)
          expect(resumed.feature.paused).toBe(false)
          expect(resumed.feature.phase).toBeGreaterThan(recolored.feature.phase)
          for (const m of [before, after, frozen1, frozen2, recolored, resumed]) {
            expect(m.foreground.count).toBeGreaterThan(1000)
            expect(m.foreground.x).toBeGreaterThan(3)
            expect(m.foreground.y).toBeGreaterThan(3)
            expect(m.foreground.right).toBeLessThan(m.webgl.resolution[0] - 3)
            expect(m.foreground.bottom).toBeLessThan(m.webgl.resolution[1] - 3)
            expect(m.webgl.linked).toBe(true)
            expect(m.webgl.compiled).toBe(true)
            expect(m.webgl.lost).toBe(false)
            expect(m.webgl.error).toBe(0)
            expect(m.webgl.phase).toBeCloseTo(m.feature.phase, 4)
            expect(m.webgl.viewAngle[0]).toBeCloseTo(m.feature.yaw, 4)
            expect(m.webgl.viewAngle[1]).toBeCloseTo(m.feature.pitch, 4)
            expect(m.documentWidth).toBeLessThanOrEqual(width + 1)
            expect(m.bodyWidth).toBeLessThanOrEqual(width + 1)
            expect(fits(m.scene, width, height)).toBe(true)
            for (const ctl of m.controls) expect(fits(ctl, width, height)).toBe(true)
          }
          const a = PNG.sync.read(first),
            b = PNG.sync.read(afterPng),
            pixels =
              pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.1 }) /
              (a.width * a.height)
          expect(pixels).toBeGreaterThan(0.005)
          expect(errors).toEqual([])
          expect(blockedRequests).toEqual([])
          const safe = (m) => {
            const { image, ...rest } = m
            return { ...rest, canvasPngSha256: sha(image) }
          }
          row.geometry = {
            before: safe(before),
            after: safe(after),
            frozen1: safe(frozen1),
            frozen2: safe(frozen2),
            recolored: safe(recolored),
            resumed: safe(resumed),
          }
          row.firstCaptureSha256 = sha(first)
          row.afterCaptureSha256 = sha(afterPng)
          row.observation = { changedPixelFraction: pixels }
          row.check =
            'Independently authored three-torus WebGL2 scene compiles/links and changes real GPU pixels; native drag updates actual camera uniforms, pause freezes real canvas pixels/phase, palette changes actual shader colours while paused, and resume advances animation. Full canvas and controls fit.'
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_VISUAL_DONUTS_AUTHORED_V1_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 4 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_VISUAL_DONUTS_AUTHORED_V1_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
