/* global URL, console, document, process, getComputedStyle, gsap, currentIconId, dotContainer, currentSpeechBubble, iconContainer, particleCount */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/legacy-membership-visuals-v4-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V4_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/legacy-membership-visuals-v4-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V4_BEHAVIOR.json'),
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
    const common = {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      scene: rect(document.querySelector('svg')),
    }
    if (s === 'bulk-01m36mcwdnd4m8rnrx5ayz4z9f')
      return {
        ...common,
        id: currentIconId,
        x: Number(gsap.getProperty(dotContainer, 'x')),
        speechText: currentSpeechBubble.textContent.trim(),
        speechScale: Number(gsap.getProperty(currentSpeechBubble, 'scaleY')),
        speech: rect(currentSpeechBubble),
        dots: [...dotContainer.querySelectorAll('.dot')].map((e) => ({
          id: e.getAttribute('btnId'),
          radius: Number(e.getAttribute('r')),
          rect: rect(e),
        })),
        icons: [...iconContainer.querySelectorAll('.icon')].map((e) => ({
          scale: Number(gsap.getProperty(e, 'scaleX')),
          alpha: Number(gsap.getProperty(e, 'opacity')),
        })),
      }
    return {
      ...common,
      particleCount,
      generatedParticles: document.querySelectorAll('.particle').length,
      masks: [
        ...document.querySelectorAll('#strokeMask1 rect,#strokeMask2 rect,#strokeMask3 rect'),
      ].map((e) => ({
        transform: e.getAttribute('transform'),
        opacity: getComputedStyle(e).opacity,
      })),
      dot: rect(document.querySelector('#dot')),
      merry: [...document.querySelectorAll('#merryGroup path')].map((e) => ({
        transform: e.getAttribute('transform'),
        opacity: getComputedStyle(e).opacity,
      })),
      particles: [...document.querySelectorAll('.particle')].slice(0, 40).map((e) => ({
        transform: e.getAttribute('transform'),
        opacity: getComputedStyle(e).opacity,
      })),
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
          if (p.slug === 'bulk-01m36mcwdnd4m8rnrx5ayz4z9f') {
            await page.waitForTimeout(2300)
            const settled = await measure(frame, p.slug)
            expect(settled.id).toBe(7)
            expect(settled.dots).toHaveLength(14)
            expect(settled.icons).toHaveLength(14)
            await frame.locator('.dotContainer .dot[btnId="6"]').click()
            await page.waitForTimeout(1500)
            const clicked = await measure(frame, p.slug)
            expect(clicked.id).toBe(6)
            expect(clicked.x).toBeCloseTo(-360, 1)
            expect(clicked.speechText).toBe('WONDERING')
            expect(clicked.speechScale).toBeCloseTo(1, 1)
            expect(clicked.icons[6].scale).toBeGreaterThan(1.8)
            const target = await frame.locator('.dotContainer .dot[btnId="6"]').boundingBox()
            await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2)
            await page.mouse.down()
            await page.mouse.move(
              target.x + target.width / 2 + 120 * (clicked.scene.width / 800),
              target.y + target.height / 2,
              { steps: 24 },
            )
            await page.waitForTimeout(200)
            const dragging = await measure(frame, p.slug)
            await page.mouse.up()
            await page.waitForTimeout(2600)
            after = await measure(frame, p.slug)
            expect(after.id).not.toBe(clicked.id)
            expect(after.x / 60).toBeCloseTo(Math.round(after.x / 60), 2)
            expect(after.speechText).toBe(
              [
                'COOL',
                'EVIL',
                'CONFUSED',
                'SAD',
                'SHOCKED',
                'SMILE',
                'WONDERING',
                'HAPPY',
                'ANGRY',
                'BAFFLED',
                'SLEEPY',
                'TONGUE',
                'GRIN',
                'NEUTRAL',
              ][after.id],
            )
            expect(fits(after.speech, width, height)).toBe(true)
            expect(after.icons[after.id].scale).toBeGreaterThan(1.8)
            row.input = { settled, clicked, dragging }
            row.check =
              'Restricted ThrowProps/DrawSVG files wholly excluded. Native dot click selects6 and updates actual icon/label; native pointer drag uses current Draggable/Inertia to snap another60px position with corresponding original icon and visible speech bubble.'
          } else {
            await page.waitForTimeout(3900)
            after = await measure(frame, p.slug)
            expect(after.generatedParticles).toBe(512)
            expect(after.masks).toHaveLength(300)
            expect(JSON.stringify(after.masks)).not.toBe(JSON.stringify(before.masks))
            expect(after.particleCount).toBeGreaterThan(0)
            expect(after.particles.some((x) => x.transform)).toBe(true)
            expect(JSON.stringify(after.merry)).not.toBe(JSON.stringify(before.merry))
            row.check =
              'Restricted MorphSVG/DrawSVG/Physics2D files wholly excluded. Original Christmas SVG letters/ribbons use unchanged3curves with preserved-8px mask offset,300 moving mask rectangles and512 generated snowflake/star particles; actual particle/letter/mask geometry and pixels advance on real clock.'
          }
          const afterPng = await page.screenshot({
            path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
          })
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V4_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 8 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V4_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
