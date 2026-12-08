/* global URL, console, document, process, innerWidth, innerHeight, getComputedStyle, animated, tlMoonFull, tlPlanet1, tlComet, planet1DrawTl, currentId, allMenuPosArray, gsap, check_status */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/legacy-membership-visuals-v2-stage'),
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V2_PLAN.json'),
      'utf8',
    ),
  ),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  output = path.join(root, '.wrangler/legacy-membership-visuals-v2-evidence')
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
      path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V2_BEHAVIOR.json'),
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
        overflow: c.overflow,
        fill: c.fill,
      }
    }
    const common = {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      viewport: { width: innerWidth, height: innerHeight },
    }
    if (s === 'bulk-01m3n43az1v5y29hpycz48fvbb') {
      const panel = document.querySelector('#toggle-wrapper'),
        wrapper = document.querySelector('#main-wrapper')
      return {
        ...common,
        scene: rect(panel),
        feature: {
          checked: document.querySelector('#toggle').checked,
          animated,
          label: rect(document.querySelector('label[for="toggle"]')),
          handler: rect(document.querySelector('.toggle-handler')),
          timelines: [tlMoonFull, tlPlanet1, tlComet, planet1DrawTl].map((t) => ({
            time: t.time(),
            paused: t.paused(),
          })),
          symbols: [...document.querySelectorAll('symbol')].map((e) => {
            const target = e.querySelector(':scope > g') || e
            return {
              id: e.id,
              transform: getComputedStyle(target).transform,
              svgTransform: target.getAttribute('transform'),
              inlineTransform: target.style.transform,
            }
          }),
          drawPaths: [...document.querySelectorAll('#planet-1 .drawPath')].map((e) => ({
            dash: getComputedStyle(e).strokeDasharray,
            offset: getComputedStyle(e).strokeDashoffset,
          })),
          clip: {
            boundary: rect(wrapper),
            controlsOutside: !panel.closest('#main-wrapper,.stars-wrapper'),
            interactiveDescendants: wrapper.querySelectorAll('input,button,label,a,[tabindex]')
              .length,
            tiles: [...wrapper.querySelectorAll('svg')].map((e) => ({
              rect: rect(e),
              href: e.querySelector('use')?.getAttributeNS('http://www.w3.org/1999/xlink', 'href'),
            })),
          },
        },
      }
    }
    if (s === 'bulk-01m3n4krma45010gptpgz59pwm')
      return {
        ...common,
        scene: rect(document.querySelector('svg')),
        feature: {
          currentId,
          positions: allMenuPosArray,
          items: [...document.querySelectorAll('.menuItem')].map((e, i) => ({
            index: i,
            cursor: getComputedStyle(e).cursor,
            rect: rect(e),
          })),
          dots: [...document.querySelectorAll('.selectionDot')].map((e) => ({
            x: Number(gsap.getProperty(e, 'x')),
            scale: Number(gsap.getProperty(e, 'scale')),
            rect: rect(e),
          })),
          icons: [...document.querySelectorAll('#dimIconGroup path')].map((e) => ({
            fill: getComputedStyle(e).fill,
            scale: Number(gsap.getProperty(e, 'scale')),
            rect: rect(e),
          })),
          viewBox: [
            ...(document.querySelector('svg').viewBox.baseVal
              ? [
                  document.querySelector('svg').viewBox.baseVal.x,
                  document.querySelector('svg').viewBox.baseVal.y,
                  document.querySelector('svg').viewBox.baseVal.width,
                  document.querySelector('svg').viewBox.baseVal.height,
                ]
              : []),
          ],
        },
      }
    const button = document.querySelector('#like-cnt')
    return {
      ...common,
      scene: rect(button),
      feature: {
        checked: check_status,
        background: getComputedStyle(button).backgroundColor,
        thumb: rect(document.querySelector('.like-btn')),
        ellipses: [...document.querySelectorAll('.like-container ellipse')].map((e) => ({
          rx: e.getAttribute('rx'),
          ry: e.getAttribute('ry'),
          ...rect(e),
        })),
      },
    }
  }, slug)
const fits = (r, w, h) => r && r.x >= -1 && r.y >= -1 && r.right <= w + 1 && r.bottom <= h + 1
async function clickMenu(page, frame, index) {
  const target = await frame.evaluate((i) => {
    const svg = document.querySelector('svg'),
      r = svg.getBoundingClientRect(),
      v = svg.viewBox.baseVal,
      scale = Math.min(r.width / v.width, r.height / v.height),
      dot = document.querySelector('#menuDot' + i)
    return {
      x: r.x + (r.width - v.width * scale) / 2 + (Number(dot.getAttribute('cx')) - v.x) * scale,
      y: r.y + (r.height - v.height * scale) / 2 + (Number(dot.getAttribute('cy')) - v.y) * scale,
    }
  }, index)
  await page.mouse.click(target.x, target.y)
  return target
}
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
          await page.waitForTimeout(p.slug === 'bulk-01m3n4krma45010gptpgz59pwm' ? 1000 : 350)
          const before = await measure(frame, p.slug),
            first = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-before.png`),
            })
          if (p.slug === 'bulk-01m3n43az1v5y29hpycz48fvbb') {
            await frame.locator('label[for="toggle"]').click()
            await page.waitForTimeout(12000)
          } else if (p.slug === 'bulk-01m3n4krma45010gptpgz59pwm') {
            row.input = await clickMenu(page, frame, 2)
            await page.waitForTimeout(1000)
          } else {
            await frame.locator('#like-cnt').click()
            await page.waitForTimeout(350)
          }
          const after = await measure(frame, p.slug),
            afterPng = await page.screenshot({
              path: path.join(output, `${p.slug}-${width}-r${run}-after.png`),
            })
          row.geometry = { before, after }
          if (p.slug === 'bulk-01m3n43az1v5y29hpycz48fvbb') {
            expect(before.feature.checked).toBe(false)
            expect(after.feature.checked).toBe(true)
            expect(after.feature.animated).toBe(true)
            expect(after.feature.timelines.every((t) => !t.paused)).toBe(true)
            expect(after.feature.timelines[0].time).toBeGreaterThan(10)
            expect(JSON.stringify(after.feature.symbols)).not.toBe(
              JSON.stringify(before.feature.symbols),
            )
            expect(JSON.stringify(after.feature.drawPaths)).not.toBe(
              JSON.stringify(before.feature.drawPaths),
            )
            expect(after.feature.clip.controlsOutside).toBe(true)
            expect(after.feature.clip.interactiveDescendants).toBe(0)
            expect(after.feature.clip.tiles.length).toBeGreaterThan(20)
            expect(after.feature.clip.boundary.overflow).toBe('clip')
            await frame.locator('label[for="toggle"]').click()
            await page.waitForTimeout(200)
            const stopped = await measure(frame, p.slug)
            await page.waitForTimeout(550)
            const still = await measure(frame, p.slug)
            expect(stopped.feature.checked).toBe(false)
            expect(still.feature.timelines.every((t) => t.paused)).toBe(true)
            expect(still.feature.timelines.map((t) => t.time)).toEqual(
              stopped.feature.timelines.map((t) => t.time),
            )
            expect(still.feature.symbols).toEqual(stopped.feature.symbols)
            for (const m of [before, after, still]) {
              expect(fits(m.scene, width, height)).toBe(true)
              expect(fits(m.feature.label, width, height)).toBe(true)
              expect(fits(m.feature.clip.boundary, width, height)).toBe(true)
            }
            row.geometry.stopped = stopped
            row.geometry.still = still
            row.intentionalClipReview = {
              verified: true,
              sourceSignature: p.sourceSignature,
              version: c.version,
              artifactSha256,
              sourceCanonicalUrl: p.sourceCanonicalUrl,
              sourceEvidence: p.intentionalBackgroundClip,
              reason:
                'Original viewport-filling decorative background deliberately overscans; only noninteractive pattern wrappers have scoped clipping. Native toggle and explanatory content are outside and entirely visible.',
              before: before.feature.clip,
              after: after.feature.clip,
              activeControlsBefore: { panel: before.scene, label: before.feature.label },
              activeControlsAfter: { panel: after.scene, label: after.feature.label },
            }
            const a = PNG.sync.read(first),
              b = PNG.sync.read(afterPng),
              panel = after.scene
            let whiteBefore = 0,
              whiteAfter = 0,
              whiteMaskChanged = 0
            for (let y = 0; y < height; y++)
              for (let x = 0; x < width; x++) {
                if (x >= panel.x && x <= panel.right && y >= panel.y && y <= panel.bottom) continue
                const i = (y * width + x) * 4,
                  w1 =
                    (a.data[i] > 230 && a.data[i + 1] > 230 && a.data[i + 2] > 230) ||
                    (a.data[i] < 100 && a.data[i + 1] < 100 && a.data[i + 2] < 100),
                  w2 =
                    (b.data[i] > 230 && b.data[i + 1] > 230 && b.data[i + 2] > 230) ||
                    (b.data[i] < 100 && b.data[i + 1] < 100 && b.data[i + 2] < 100)
                whiteBefore += Number(w1)
                whiteAfter += Number(w2)
                whiteMaskChanged += Number(w1 !== w2)
              }
            expect(whiteBefore).toBeGreaterThan(100)
            expect(whiteAfter).toBeGreaterThan(100)
            expect(whiteMaskChanged).toBeGreaterThan(20)
            row.geometry.actualPatternInk = {
              outlineBefore: whiteBefore,
              outlineAfter: whiteAfter,
              changedOutlineMask: whiteMaskChanged,
              excludedPanel: panel,
            }
          } else if (p.slug === 'bulk-01m3n4krma45010gptpgz59pwm') {
            expect(before.feature.currentId).toBe(0)
            expect(after.feature.currentId).toBe(2)
            expect(after.feature.icons[2].fill).toBe('rgb(255, 255, 255)')
            expect(after.feature.icons[2].scale).toBeCloseTo(1.2, 2)
            expect(after.feature.items[2].cursor).toBe('auto')
            for (const dot of after.feature.dots)
              expect(dot.x).toBeCloseTo(after.feature.positions[2].x, 1)
            for (const i of after.feature.items) expect(fits(i.rect, width, height)).toBe(true)
            row.inputBack = await clickMenu(page, frame, 0)
            await page.waitForTimeout(1000)
            const reset = await measure(frame, p.slug)
            expect(reset.feature.currentId).toBe(0)
            expect(reset.feature.icons[0].fill).toBe('rgb(255, 255, 255)')
            expect(reset.feature.icons[2].fill).toBe('rgb(147, 135, 169)')
            for (const dot of reset.feature.dots)
              expect(dot.x).toBeCloseTo(reset.feature.positions[0].x, 1)
            row.geometry.reset = reset
          } else {
            expect(before.feature.checked).toBe(false)
            expect(after.feature.checked).toBe(true)
            expect(after.feature.ellipses.length).toBe(15)
            expect(
              after.feature.ellipses.filter((e) => Number(e.rx) > 0 && e.width > 1).length,
            ).toBeGreaterThan(10)
            const centers = after.feature.ellipses.map((e) => ({
              x: e.x + e.width / 2,
              y: e.y + e.height / 2,
            }))
            const center = {
              x: centers.reduce((s, c) => s + c.x, 0) / centers.length,
              y: centers.reduce((s, c) => s + c.y, 0) / centers.length,
            }
            expect(center.x).toBeCloseTo(after.scene.x + after.scene.width / 2, 0)
            expect(center.y).toBeCloseTo(after.scene.y + after.scene.height / 2, 0)
            row.geometry.burstCenter = center
            expect(fits(after.scene, width, height)).toBe(true)
            await frame.locator('#like-cnt').click()
            await page.waitForTimeout(550)
            const reset = await measure(frame, p.slug)
            expect(reset.feature.checked).toBe(false)
            expect(reset.feature.background).toBe('rgba(255, 255, 255, 0.3)')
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
            p.slug === 'bulk-01m3n43az1v5y29hpycz48fvbb'
              ? 'Whole legacy DrawSVG excluded; native checkbox starts actual source symbol transforms and delayed path tracing, visible source pattern outlines change, off pauses actual SVG clocks/transforms. Continuous CSS star field stays as originally designed, and bounded decorative clip never contains controls.'
              : p.slug === 'bulk-01m3n4krma45010gptpgz59pwm'
                ? 'Whole unused legacy MorphSVG excluded; two native icon selections move actual coloured mask dots and restore correct per-target fill/scale/cursor with GSAP3 cycle-equivalent individual tweens; all4 controls fit.'
                : 'Whole unused legacy DrawSVG excluded; native like toggles the original elastic thumb/button and15 actual mo.js particle ellipses around the shared button center, then second native click restores unchecked colour.'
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
          path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V2_BEHAVIOR.json'),
          JSON.stringify(report, null, 2) + '\n',
        )
      }
} finally {
  await browser.close()
  server.close()
}
report.complete = report.items.length === 12 && report.items.every((x) => x.passed)
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V2_BEHAVIOR.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!report.complete) process.exitCode = 1
