import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { chromium } from '@playwright/test'
import { PNG } from 'pngjs'
import { assertDeployableFiles, assertReconstructionMetadata } from './deployable-assets.mjs'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const planVersion = process.env.ROOT_HOVER_PROOF_VERSION === '2' ? 'V2' : 'V1'
const app = path.resolve(import.meta.dirname, '..'),
  repo = path.resolve(app, '../..'),
  stage = path.join(
    app,
    process.argv.includes('--root-stage')
      ? '.wrangler/reconstructed-preview'
      : '.wrangler/root-hover-v1-stage',
  ),
  plan = JSON.parse(
    await fs.readFile(
      path.join(repo, 'docs/evidence/SELF_HOSTED_ROOT_HOVER_' + planVersion + '_REPAIRS.json'),
    ),
  ),
  catalog = JSON.parse(await fs.readFile(path.join(stage, 'catalog.json'))),
  origin = 'http://127.0.0.1:5442'
const sha = (x) => createHash('sha256').update(x).digest('hex')
const report = {
  scope: 'source-preserving-css-hover-not-original-visual-comparison',
  checkedAt: new Date().toISOString(),
  complete: false,
  items: [],
}
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin)
    if (url.pathname === '/harness') {
      res.writeHead(200, { 'content-type': 'text/html' })
      res.end(
        '<style>html,body{margin:0;height:100%}iframe{border:0;width:100vw;height:100vh;display:block}</style><iframe sandbox="allow-scripts"></iframe>',
      )
      return
    }
    const [, , slug, version, ...parts] = url.pathname.split('/'),
      item = catalog[slug],
      file = '/' + parts.join('/')
    if (!item || item.version !== version || !item.files.includes(file)) throw Error('not found')
    const b = await fs.readFile(path.join(stage, 'runtime', slug, version, file))
    res.writeHead(200, {
      'content-type':
        {
          '.html': 'text/html',
          '.js': 'text/javascript',
          '.css': 'text/css',
          '.svg': 'image/svg+xml',
        }[path.extname(file)] ?? 'text/plain',
      'content-security-policy': internalPreviewPolicy(
        origin + '/runtime/' + slug + '/' + version + '/',
        [],
        file.endsWith('.txt'),
      ),
      'access-control-allow-origin': '*',
    })
    res.end(b)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
})
await new Promise((resolve) => server.listen(5442, '127.0.0.1', resolve))
for (const [slug, item] of Object.entries(catalog).filter(([slug]) =>
  plan.items.some((row) => row.slug === slug),
)) {
  for (const file of item.hashes) {
    const b = await fs.readFile(path.join(stage, 'runtime', slug, item.version, file.path))
    if (sha(b) !== file.sha256) throw Error('ARTIFACT_DRIFT ' + slug)
  }
  await assertDeployableFiles(path.join(stage, 'runtime', slug, item.version), item.hashes)
  assertReconstructionMetadata(
    JSON.parse(
      await fs.readFile(path.join(stage, 'runtime', slug, item.version, 'RECONSTRUCTION.json')),
    ),
    item.canonicalUrl,
  )
}
const browser = await chromium.launch()
const styles = (body) =>
  [...body.querySelectorAll('*')].slice(0, 500).flatMap((e) =>
    ['', '::before', '::after'].map((p) => {
      const s = getComputedStyle(e, p || null)
      return [
        s.transform,
        s.top,
        s.right,
        s.bottom,
        s.left,
        s.margin,
        s.padding,
        s.letterSpacing,
        s.opacity,
        s.clipPath,
        s.filter,
        s.color,
        s.backgroundColor,
        s.backgroundPosition,
        s.width,
        s.height,
        s.textShadow,
        s.boxShadow,
      ].join('|')
    }),
  )
try {
  for (const item of Object.entries(catalog)
    .filter(([slug]) => plan.items.some((p) => p.slug === slug))
    .map(([slug, item]) => ({ ...item, slug })))
    for (const width of [1280, 390])
      for (const run of [1, 2]) {
        const row = {
          slug: item.slug,
          version: item.version,
          sourceSignature: item.reconstruction.sourceSignature,
          artifactSha256: sha(JSON.stringify(item.hashes)),
          width,
          height: width === 1280 ? 800 : 844,
          run,
          sandbox: 'allow-scripts',
          errors: [],
          blockedRequests: [],
          passed: false,
        }
        const page = await browser.newPage({ viewport: { width, height: row.height } })
        page.on('pageerror', (e) => row.errors.push(e.message))
        page.on('console', (e) => {
          if (e.type() === 'error') row.errors.push(e.text())
        })
        page.on('response', (r) => {
          if (r.status() >= 400) row.errors.push('HTTP_' + r.status() + ':' + r.url())
        })
        await page.route('**/*', (route) => {
          if (
            new URL(route.request().url()).origin === origin &&
            ['GET', 'HEAD'].includes(route.request().method())
          )
            return route.continue()
          row.blockedRequests.push(route.request().url())
          return route.abort()
        })
        try {
          await page.goto(origin + '/harness')
          const url = origin + '/runtime/' + item.slug + '/' + item.version + '/index.html'
          await page.locator('iframe').evaluate((e, url) => (e.src = url), url)
          const frame = await (await page.locator('iframe').elementHandle()).contentFrame()
          await frame.waitForURL(url)
          await page.waitForTimeout(2500)
          const scope = page.frameLocator('iframe')
          let success = false
          for (const selector of item.reconstruction.probe.selectors.slice(0, 8)) {
            let target
            try {
              target = scope.locator(selector).first()
              if (!(await target.isVisible())) continue
              await target.scrollIntoViewIfNeeded({ timeout: 1500 })
              await page.mouse.move(0, 0)
              await page.waitForTimeout(650)
              const beforeStyles = await scope.locator('body').evaluate(styles),
                beforeScroll = await frame.evaluate(() => scrollY),
                before = await page.locator('iframe').screenshot()
              await target.hover({ timeout: 1800 })
              await page.waitForTimeout(750)
              const afterStyles = await scope.locator('body').evaluate(styles),
                after = await page.locator('iframe').screenshot()
              const changed = beforeStyles.filter((s, i) => s !== afterStyles[i]).length
              const hovering = await target.evaluate((e) => e.matches(':hover'))
              let pixels = 0
              const a = PNG.sync.read(before),
                b = PNG.sync.read(after)
              for (let i = 0; i < a.data.length; i += 4)
                if (
                  Math.abs(a.data[i] - b.data[i]) +
                    Math.abs(a.data[i + 1] - b.data[i + 1]) +
                    Math.abs(a.data[i + 2] - b.data[i + 2]) >
                  24
                )
                  pixels++
              const geometry = await scope.locator('body').evaluate((body) => ({
                documentWidth: document.documentElement.scrollWidth,
                bodyWidth: body.scrollWidth,
                scrollY,
              }))
              if (
                !hovering ||
                changed === 0 ||
                pixels / (a.width * a.height) < 0.00002 ||
                beforeScroll !== geometry.scrollY
              )
                continue
              const targetBounds = await target.boundingBox()
              if (
                !targetBounds ||
                targetBounds.x < -1 ||
                targetBounds.y < -1 ||
                targetBounds.x + targetBounds.width > width + 1 ||
                targetBounds.y + targetBounds.height > row.height + 1
              )
                continue
              row.overflow = Math.max(geometry.documentWidth, geometry.bodyWidth) > width + 2
              row.geometry = { ...geometry, target: targetBounds }
              row.firstCaptureSha256 = sha(before)
              row.afterCaptureSha256 = sha(after)
              row.changedPixelRatio = pixels / (a.width * a.height)
              row.check =
                'Trusted pointer enters original CSS hover selector ' +
                selector +
                '; source styles and visible pixels change without page scrolling; pointer leaves afterward.'
              row.observation = {
                selector,
                hovering,
                changedStyles: changed,
                beforeStyleSha256: sha(JSON.stringify(beforeStyles)),
                afterStyleSha256: sha(JSON.stringify(afterStyles)),
              }
              await page.mouse.move(0, 0)
              await page.waitForTimeout(750)
              row.observation.hoverEnded = await target.evaluate((e) => !e.matches(':hover'))
              if (!row.observation.hoverEnded) continue
              const folder = path.join(stage, 'evidence', item.slug)
              await fs.mkdir(folder, { recursive: true })
              await fs.writeFile(path.join(folder, width + '-' + run + '-before.png'), before)
              await fs.writeFile(path.join(folder, width + '-' + run + '-after.png'), after)
              success = true
              break
            } catch (e) {
              row.observationAttempts ??= []
              row.observationAttempts.push({ selector, error: e.message.slice(0, 150) })
            }
          }
          row.passed = success && !row.overflow && !row.errors.length && !row.blockedRequests.length
          if (!row.passed) row.failure = 'NO_STRICT_SOURCE_HOVER_PROOF_OR_RUNTIME_FAILURE'
        } catch (e) {
          row.errors.push(e.message)
        } finally {
          await page.close()
          report.items.push(row)
          console.log(item.slug, width, run, row.passed, row.errors[0] ?? '')
        }
      }
  report.complete = true
  await fs.writeFile(
    path.join(repo, 'docs/evidence/SELF_HOSTED_ROOT_HOVER_' + planVersion + '_ROOT_RECHECK.json'),
    JSON.stringify(report, null, 2) + '\n',
  )
  if (report.items.length !== plan.items.length * 4 || report.items.some((row) => !row.passed))
    throw Error('ROOT_HOVER_RECHECK_FAILED')
  console.log('root source hover recheck', plan.items.length)
} finally {
  await browser.close()
  server.close()
}
