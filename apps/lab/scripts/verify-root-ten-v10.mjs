/* global document, getComputedStyle, console, URL, innerWidth, innerHeight */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v10-stage'),
  folder = path.join(app, '.wrangler/root-ten-v10-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1010_PLAN.json'),
    'utf8',
  ),
)
const sha = (x) => createHash('sha256').update(x).digest('hex')
let base
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
}
const server = createServer(async (req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405)
      res.end()
      return
    }
    const url = new URL(req.url, base)
    if (url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html' })
      res.end(
        '<style>html,body{margin:0;width:100%;height:100%}iframe{width:100%;height:100%;display:block;border:0}</style><iframe sandbox="allow-scripts"></iframe>',
      )
      return
    }
    const [, , slug, version, ...rest] = url.pathname.split('/'),
      item = catalog[slug]
    const file = rest.join('/') ? '/' + rest.join('/') : '/index.html'
    if (!item || item.version !== version || !item.files.includes(file)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': internalPreviewPolicy(
        base + '/runtime/' + slug + '/' + version + '/',
        [],
        false,
      ),
    })
    res.end(
      req.method === 'HEAD'
        ? undefined
        : await readFile(path.join(stage, 'runtime', slug, version, file)),
    )
  } catch (error) {
    res.writeHead(500)
    res.end(error.message)
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
base = 'http://127.0.0.1:' + server.address().port
const report = {
  checkedAt: new Date().toISOString(),
  complete: false,
  networkPolicy: {
    allowedOrigin: base,
    allowedMethods: ['GET', 'HEAD'],
    allOtherNetworkBlocked: true,
  },
  items: [],
}
const browser = await chromium.launch()
try {
  for (const itemPlan of plan.items) {
    const { slug } = itemPlan,
      item = catalog[slug]
    for (const f of item.hashes) {
      if (sha(await readFile(path.join(stage, 'runtime', slug, item.version, f.path))) !== f.sha256)
        throw Error('PACKAGED_SHA_MISMATCH')
    }
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ])
      for (const run of [1, 2]) {
        const page = await browser.newPage({ viewport }),
          errors = [],
          blocked = []
        page.on('pageerror', (e) => errors.push(e.message))
        await page.route('**/*', async (route) => {
          const r = route.request()
          if (new URL(r.url()).origin === base && ['GET', 'HEAD'].includes(r.method()))
            return route.continue()
          blocked.push(r.url())
          return route.abort()
        })
        await page.goto(base)
        await page
          .locator('iframe')
          .evaluate(
            (el, src) => (el.src = src),
            '/runtime/' +
              slug +
              '/' +
              item.version +
              '/' +
              (item.entryDocument === 'directory' ? '' : 'index.html'),
          )
        const scope = page.frameLocator('iframe')
        await scope.locator('body').waitFor()
        await page.waitForTimeout(500)
        let before, after, observation, check

        const title = scope.locator('.Title')
        await expect(title).toContainText('Daily Note')
        await expect(scope.locator('.Title-sub')).toHaveText('feelings')
        const initial = await title.evaluate((el) => ({
          shadow: getComputedStyle(el).textShadow,
          color: getComputedStyle(el).color,
        }))
        before = await page.screenshot()
        await title.hover()
        await page.waitForTimeout(450)
        const hovered = await title.evaluate((el) => ({
          shadow: getComputedStyle(el).textShadow,
          color: getComputedStyle(el).color,
        }))
        expect(hovered.shadow).not.toBe(initial.shadow)
        expect(hovered.color).not.toBe(initial.color)
        after = await page.screenshot()
        await page.mouse.move(0, 0)
        await page.waitForTimeout(450)
        await expect
          .poll(() => title.evaluate((el) => getComputedStyle(el).textShadow))
          .toBe(initial.shadow)
        await page.keyboard.press('Tab')
        await expect(title).toBeFocused()
        await page.waitForTimeout(450)
        expect(await title.evaluate((el) => getComputedStyle(el).textShadow)).toBe(hovered.shadow)
        await expect(scope.locator('.motion-note')).toContainText('원본 외부 스타일')
        expect(await scope.locator('.Me').count()).toBe(0)
        const bounds = await title.evaluate((el) => {
          const r = el.getBoundingClientRect()
          return { left: r.left, right: r.right, width: innerWidth }
        })
        expect(bounds.left).toBeGreaterThanOrEqual(0)
        expect(bounds.right).toBeLessThanOrEqual(viewport.width)
        observation = {
          initial,
          hovered,
          bounds,
          sourceOnlyOriginalDom: true,
          sourceCssRecovered: false,
          independentNewHoverAndFocus: true,
          sourceMotionRecoveryClaimed: false,
        }
        check =
          'source-title-and-subtitle-structure-with-disclosed-independent-css-native-hover-reset-keyboard-focus-and-visible-shadow-color-transition'
        await page.screenshot({
          path: path.join(folder, slug + '-' + viewport.width + '-' + run + '-full.png'),
        })
        const first = PNG.sync.read(before),
          last = PNG.sync.read(after)
        if (first.width !== last.width || first.height !== last.height)
          throw Error('CAPTURE_SIZE_CHANGED')
        const changedPixelRatio =
          pixelmatch(first.data, last.data, null, first.width, first.height, { threshold: 0.1 }) /
          (first.width * first.height)
        expect(changedPixelRatio).toBeGreaterThan(0.005)
        const geometry = await scope.locator('body').evaluate((body) => ({
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: body.scrollWidth,
          documentHeight: document.documentElement.scrollHeight,
          bodyHeight: body.scrollHeight,
          width: innerWidth,
          height: innerHeight,
        }))
        const overflow = Math.max(geometry.documentWidth, geometry.bodyWidth) > viewport.width + 2
        expect(overflow).toBe(false)
        expect(errors).toEqual([])
        expect(blocked).toEqual([])
        const stem = slug + '-' + viewport.width + '-' + run
        await writeFile(path.join(folder, stem + '-before.png'), before)
        await writeFile(path.join(folder, stem + '-after.png'), after)
        report.items.push({
          slug,
          version: item.version,
          sourceSignature: itemPlan.sourceSignature,
          artifactSha256: sha(JSON.stringify(item.hashes)),
          ...viewport,
          run,
          passed: true,
          errors,
          blocked,
          overflow,
          geometry,
          sandbox: 'allow-scripts',
          firstCaptureSha256: sha(before),
          afterCaptureSha256: sha(after),
          changedPixelRatio,
          check,
          observation,
        })
        console.log(slug, viewport.width, run, 'passed', changedPixelRatio)
        await page.close()
      }
  }
  report.complete = true
  await writeFile(path.join(folder, 'BEHAVIOR.json'), JSON.stringify(report, null, 2) + '\n')
  console.log('root native runs', report.items.length)
} catch (error) {
  report.failure = error.message
  await writeFile(path.join(folder, 'FAILED.json'), JSON.stringify(report, null, 2) + '\n')
  throw error
} finally {
  await browser.close()
  await new Promise((resolve) => server.close(resolve))
}
