/* global URL, console, document, process, innerWidth, innerHeight */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/local-visuals-v15-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V15_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/local-visuals-v15-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V15_BEHAVIOR.json'),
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
    const canvas = document.querySelector('canvas'),
      rect = canvas.getBoundingClientRect(),
      gl = canvas.getContext('webgl2'),
      program = gl?.getParameter(gl.CURRENT_PROGRAM),
      uniform = (name) => {
        const location = gl.getUniformLocation(program, name)
        const value = gl.getUniform(program, location)
        return typeof value === 'number' ? value : Array.from(value)
      }
    return {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      viewport: { width: innerWidth, height: innerHeight },
      scene: {
        x: rect.x,
        y: rect.y,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      },
      feature: {
        context: 'webgl2',
        lost: gl.isContextLost(),
        linked: gl.getProgramParameter(program, gl.LINK_STATUS),
        error: gl.getError(),
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        time: uniform('u_time'),
        mouse: uniform('u_mouse'),
        resolution: uniform('u_resolution'),
        shaders: gl.getAttachedShaders(program).map((s) => ({
          type: gl.getShaderParameter(s, gl.SHADER_TYPE),
          compiled: gl.getShaderParameter(s, gl.COMPILE_STATUS),
          source: gl.getShaderSource(s),
        })),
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
          await page.waitForTimeout(700)
          const before = await measure(frame),
            first = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-before.png`),
            })
          await page.mouse.move(width * 0.5, height * 0.5)
          await page.mouse.down()
          await page.mouse.move(width * 0.8, height * 0.3, { steps: 6 })
          await expect
            .poll(
              async () => {
                const m = await measure(frame)
                return (
                  m.feature.mouse[2] === 1 &&
                  m.feature.mouse[0] > width * 0.6 &&
                  m.feature.mouse[1] < height * 0.45
                )
              },
              { timeout: 10000, intervals: [100] },
            )
            .toBe(true)
          await page.waitForTimeout(600)
          const after = await measure(frame),
            afterPng = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
            })
          expect(after.feature.time).toBeGreaterThan(before.feature.time + 0.2)
          expect(after.feature.mouse[2]).toBe(1)
          await page.mouse.up()
          await expect
            .poll(async () => (await measure(frame)).feature.mouse[2], {
              timeout: 5000,
              intervals: [100],
            })
            .toBe(-1)
          const released = await measure(frame),
            sourceHtml = await readFile(
              path.join(stage, 'runtime', p.slug, c.version, 'index.html'),
              'utf8',
            ),
            expected = new Set(
              [
                ...sourceHtml.matchAll(
                  /<script id="(?:vertex|fragment)Shader"[^>]*>([\s\S]*?)<\/script>/g,
                ),
              ].map((m) => sha(m[1].trim())),
            )
          expect(expected.size).toBe(2)
          const safe = (m) => ({
            ...m,
            feature: {
              ...m.feature,
              shaders: m.feature.shaders.map(({ source, ...s }) => ({
                ...s,
                sha256: sha(source.trim()),
              })),
            },
          })
          for (const m of [before, after, released]) {
            expect(m.feature.lost).toBe(false)
            expect(m.feature.linked).toBe(true)
            expect(m.feature.error).toBe(0)
            expect(m.feature.canvasWidth).toBe(width)
            expect(m.feature.canvasHeight).toBe(height)
            expect(m.feature.resolution).toEqual([width, height])
            expect(m.feature.shaders.length).toBe(2)
            for (const shader of m.feature.shaders) {
              expect(shader.compiled).toBe(true)
              expect(expected.has(sha(shader.source.trim()))).toBe(true)
            }
            expect(fits(m.scene, width, height)).toBe(true)
            expect(m.documentWidth).toBeLessThanOrEqual(width + 1)
            expect(m.bodyWidth).toBeLessThanOrEqual(width + 1)
          }
          row.geometry = { before: safe(before), after: safe(after), released: safe(released) }
          const a = PNG.sync.read(first),
            b = PNG.sync.read(afterPng),
            pixels =
              pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.1 }) /
              (a.width * a.height)
          expect(pixels).toBeGreaterThan(0.005)
          expect(errors).toEqual([])
          expect(blockedRequests).toEqual([])
          row.firstCaptureSha256 = sha(first)
          row.afterCaptureSha256 = sha(afterPng)
          row.observation = { changedPixelFraction: pixels }
          row.check =
            'Unchanged original GLSL vertex/fragment SHA compile and link in actual WebGL2; time and resolution uniforms advance, trusted native drag changes the original smoothed camera mouse uniform and release resets its flag; original cube/floor roll rendering changes real pixels without external requests.'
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V15_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 4 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V15_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
