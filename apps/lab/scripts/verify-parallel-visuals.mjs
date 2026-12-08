import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { prepareAuthoredReconstructions } from './prepare-authored-reconstructions.mjs'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const root = path.resolve(import.meta.dirname, '..'),
  repo = path.resolve(root, '../..'),
  base = 'http://127.0.0.1:5178'
const plan = JSON.parse(
  await readFile(path.join(repo, 'docs/evidence/SELF_HOSTED_PARALLEL_VISUALS_PLAN.json'), 'utf8'),
)
const stage = path.join(root, '.wrangler/parallel-visuals-stage')
const catalog = await prepareAuthoredReconstructions({ root, stage, plans: plan.items })
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
}
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, base)
    if (url.pathname === '/__verify__') {
      res.writeHead(200, { 'Content-Type': 'text/html' })
      res.end(
        '<style>html,body{margin:0;height:100%;overflow:hidden}iframe{width:100%;height:100%;border:0}</style><iframe sandbox="allow-scripts"></iframe>',
      )
      return
    }
    if (url.pathname === '/favicon.ico') {
      res.writeHead(204)
      res.end()
      return
    }
    const [, , slug, version, ...parts] = url.pathname.split('/'),
      item = catalog[slug],
      file = '/' + parts.join('/')
    if (!item || item.version !== version || !item.files.includes(file)) {
      res.writeHead(404)
      res.end()
      return
    }
    const body = await readFile(path.join(stage, url.pathname))
    res.writeHead(200, {
      'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
      'Content-Security-Policy': internalPreviewPolicy(`${base}/runtime/${slug}/${version}/`, []),
      'Referrer-Policy': 'no-referrer',
    })
    res.end(body)
  } catch (error) {
    res.writeHead(500)
    res.end(String(error))
  }
})
await new Promise((resolve) => server.listen(5178, '127.0.0.1', resolve))
const hash = (b) => createHash('sha256').update(b).digest('hex')
const browser = await chromium.launch()
let prior = []
try {
  prior = JSON.parse(
    await readFile(
      path.join(repo, 'docs/evidence/SELF_HOSTED_PARALLEL_VISUALS_BEHAVIOR.json'),
      'utf8',
    ),
  ).items
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
const report = {
  checkedAt: new Date().toISOString(),
  basis: 'independent-authored-visual-behavior-in-opaque-sandbox',
  complete: false,
  items: prior.filter(
    (record) =>
      record.passed &&
      catalog[record.slug]?.version === record.version &&
      plan.items.find((item) => item.slug === record.slug)?.sourceSignature ===
        record.sourceSignature,
  ),
  held: plan.held,
}

const evidenceDirectory = path.join(root, '.wrangler/parallel-visuals-evidence')
await mkdir(evidenceDirectory, { recursive: true })
async function behavior(index, scope, page) {
  const button = scope.locator('button').first()
  if ([4, 5, 7, 8, 10, 11, 29, 31, 36].includes(index)) {
    const selector = {
      4: '.map-card',
      5: '.half-text',
      7: '.caption-card',
      8: '.socials button',
      10: '.polaroid',
      11: '.three-text',
      29: '.circle-overlay',
      31: '.social-icon',
      36: '.underline',
    }[index]
    const control = scope.locator(selector).first()
    await control.click()
    await expect(control).toHaveAttribute('aria-pressed', 'true')
    return 'declared-hover/tap-state-activated'
  }
  if (index === 0) {
    await scope.locator('#right').click()
    await expect(scope.locator('canvas')).toHaveAttribute('data-lane', '1')
    return 'racing-car-lane-changes'
  }
  if (index === 2) {
    const box = await scope.locator('canvas').boundingBox()
    for (const y of [40, 80, 120, 160, 220]) {
      for (let x = 25; x < box.width; x += 35) await page.mouse.move(box.x + x, box.y + y)
    }
    await expect
      .poll(async () => Number(await scope.locator('#score').textContent()))
      .toBeGreaterThan(0)
    return 'cube-slicing-increases-score'
  }
  if (index === 12) {
    const before = await scope.locator('#clockwords').textContent()
    await scope.locator('#minute').click()
    await expect(scope.locator('#clockwords')).not.toHaveText(before)
    return 'word-clock-minute-advances'
  }
  if (index === 13) {
    await scope.locator('#nextscreen').click()
    await expect
      .poll(() => scope.locator('.monitor-content').evaluate((e) => e.scrollTop))
      .toBeGreaterThan(50)
    return 'monitor-content-scrolls'
  }
  if (index === 15) {
    await scope.locator('#scroll-demo-button').click()
    await expect
      .poll(() => scope.locator('.scroll-demo').getAttribute('data-progress'))
      .not.toBe('0')
    return 'scroll-progress-changes-shape'
  }
  if (index === 16) {
    await scope.locator('#zoom-more').click()
    await expect
      .poll(() =>
        scope
          .locator('.zoom-scroll')
          .evaluate((e) => Number(e.style.getPropertyValue('--progress'))),
      )
      .toBeGreaterThan(0.1)
    return 'background-scale-tracks-scroll'
  }
  if (index === 17) {
    await scope.locator('#wheel-next').click()
    await expect
      .poll(() =>
        scope
          .locator('.wheel-scroll')
          .evaluate((e) => Number(e.style.getPropertyValue('--scroll'))),
      )
      .toBeGreaterThan(0.1)
    return 'mouse-indicator-tracks-scroll'
  }
  if (index === 18) {
    await scope.locator('#next').click()
    await expect(scope.locator('body')).toHaveAttribute('data-slide', '1')
    return 'image-slider-selects-next-scene'
  }
  if (index === 19) {
    await scope.locator('#direction').click()
    await expect
      .poll(() => scope.locator('.pointer-text').evaluate((e) => e.style.getPropertyValue('--ry')))
      .toBe('18deg')
    return 'pointer-direction-rotates-text'
  }
  if (index === 34) {
    await scope.locator('#select-text').click()
    await expect(scope.locator('.selection-text')).toHaveClass(/selected/)
    return 'text-selection-gradient-active'
  }
  if (index === 35) {
    await button.click()
    return 'generated-multilayer-shadow-animates'
  }
  if (index === 25) {
    await expect(scope.locator('.loader-item')).toHaveCount(10)
    return 'ten-distinct-loader-elements-render'
  }
  if (index === 24) {
    return 'svg-plane-orbits-path'
  }
  if (index === 48) {
    const box = await scope.locator('canvas').boundingBox()
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.4)
    return '3d-head-and-smoke-render-with-pointer-camera'
  }
  return scope
    .locator('canvas')
    .count()
    .then((count) => (count ? 'canvas/webgl-motion-observed' : 'css/svg-animation-observed'))
}
try {
  for (const item of plan.items) {
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ]) {
      for (let run = 1; run <= 2; run++) {
        if (
          report.items.some(
            (record) =>
              record.slug === item.slug &&
              record.version === catalog[item.slug].version &&
              record.width === viewport.width &&
              record.run === run &&
              record.passed,
          )
        )
          continue
        const record = {
          slug: item.slug,
          index: item.index,
          version: catalog[item.slug].version,
          sourceSignature: item.sourceSignature,
          ...viewport,
          run,
          passed: false,
          errors: [],
        }
        const page = await browser.newPage({ viewport })
        page.setDefaultTimeout(5000)
        try {
          page.on('pageerror', (error) => record.errors.push(error.message))
          page.on('console', (msg) => {
            if (msg.type() === 'error') record.errors.push(msg.text())
          })
          page.on('response', (res) => {
            if (res.url().includes('/runtime/') && res.status() >= 400)
              record.errors.push('HTTP_' + res.status() + ': ' + res.url())
          })
          await page.route('**/*', (route) => {
            const host = new URL(route.request().url()).hostname
            if (host !== '127.0.0.1') {
              record.errors.push('EXTERNAL_REQUEST: ' + route.request().url())
              return route.abort()
            }
            return route.continue()
          })
          await page.goto(base + '/__verify__')
          const runtime = `${base}/runtime/${item.slug}/${catalog[item.slug].version}/index.html`
          await page.locator('iframe').evaluate((e, url) => (e.src = url), runtime)
          const frame = await (await page.locator('iframe').elementHandle()).contentFrame()
          await frame.waitForURL(runtime, { waitUntil: 'load' })
          const scope = page.frameLocator('iframe')
          await page.waitForTimeout(350)
          const beforeStyle =
            item.index === 30
              ? await scope
                  .locator('.pastel-gradient')
                  .evaluate((e) => getComputedStyle(e).backgroundPosition)
              : null
          const first = await page.locator('iframe').screenshot()
          record.check = await behavior(item.index, scope, page)
          record.observationIntervalMs = item.observation?.intervalMs ?? 650
          await page.waitForTimeout(record.observationIntervalMs)
          const second = await page.locator('iframe').screenshot()
          const a = PNG.sync.read(first),
            b = PNG.sync.read(second)
          record.changedPixelRatio =
            pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.15 }) /
            (a.width * a.height)
          if (item.index === 30) {
            const afterStyle = await scope
              .locator('.pastel-gradient')
              .evaluate((e) => getComputedStyle(e).backgroundPosition)
            let paintedChanges = 0
            for (let i = 0; i < a.data.length; i += 4)
              if (
                Math.max(
                  Math.abs(a.data[i] - b.data[i]),
                  Math.abs(a.data[i + 1] - b.data[i + 1]),
                  Math.abs(a.data[i + 2] - b.data[i + 2]),
                ) >= 2
              )
                paintedChanges++
            record.slowGradient = {
              beforeStyle,
              afterStyle,
              paintedRgbPixelRatioAt2: paintedChanges / (a.width * a.height),
            }
          }
          record.captureSha256 = { first: hash(first), second: hash(second) }
          record.overflow = await scope
            .locator('body')
            .evaluate(
              (e) =>
                document.documentElement.scrollWidth > innerWidth + 2 ||
                e.scrollWidth > innerWidth + 2,
            )
          if (record.overflow) throw Error('UNINTENDED_HORIZONTAL_OVERFLOW')
          if (await scope.locator('canvas').count()) {
            const image = PNG.sync.read(await scope.locator('canvas').screenshot())
            const colors = new Set()
            for (let i = 0; i < image.data.length; i += 28)
              colors.add([...image.data.subarray(i, i + 3)].join(','))
            record.canvasUniqueColors = colors.size
            if (colors.size < 16) throw Error('EMPTY_CANVAS_OR_WEBGL')
            const webglError = await scope.locator('canvas').evaluate((e) => {
              if (e.getContext('2d')) return null
              const gl = e.getContext('webgl')
              return gl ? gl.getError() : null
            })
            if (webglError) throw Error('WEBGL_ERROR_' + webglError)
          }
          if (
            record.changedPixelRatio < 0.00002 &&
            !(
              item.index === 30 &&
              record.slowGradient.beforeStyle !== record.slowGradient.afterStyle &&
              record.slowGradient.paintedRgbPixelRatioAt2 > 0.001 &&
              record.observationIntervalMs >= 3500
            )
          )
            throw Error('NO_MEANINGFUL_VISUAL_CHANGE')
          if (record.errors.length) throw Error('RUNTIME_ERRORS')
          record.passed = true
          await writeFile(
            path.join(evidenceDirectory, `${item.slug}-${viewport.width}-r${run}.png`),
            second,
          )
        } catch (error) {
          record.failureCode = error.message.split('\n')[0]
        } finally {
          await page.close()
        }
        report.items.push(record)
      }
    }
    if (report.items.length % 24 === 0) {
      console.log('Visual behavior checked', report.items.length, '/', plan.items.length * 4)
      await writeFile(
        path.join(repo, 'docs/evidence/SELF_HOSTED_PARALLEL_VISUALS_BEHAVIOR.json'),
        JSON.stringify(report, null, 2) + '\n',
      )
    }
  }
  report.complete = true
  report.passed = report.items.filter((x) => x.passed).length
  report.examplePassed = plan.items.filter(
    (item) =>
      report.items.filter((x) => x.slug === item.slug).length === 4 &&
      report.items.filter((x) => x.slug === item.slug).every((x) => x.passed),
  ).length
  await writeFile(
    path.join(repo, 'docs/evidence/SELF_HOSTED_PARALLEL_VISUALS_BEHAVIOR.json'),
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log(
    'Visual behavior passed',
    report.passed,
    '/',
    report.items.length,
    'examples',
    report.examplePassed,
    '/',
    plan.items.length,
  )
} finally {
  await browser.close()
  await new Promise((resolve) => server.close(resolve))
}
