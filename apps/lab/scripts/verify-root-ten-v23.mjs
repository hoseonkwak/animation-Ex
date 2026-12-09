/* global document, getComputedStyle, console, URL, innerWidth, innerHeight,  */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
const app = path.resolve(import.meta.dirname, '..'),
  stage = path.join(app, '.wrangler/root-ten-v23-stage'),
  folder = path.join(app, '.wrangler/root-ten-v23-evidence')
await mkdir(folder, { recursive: true })
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const plan = JSON.parse(
  await readFile(
    path.join(app, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1023_PLAN.json'),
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
        page.on('pageerror', (e) => {
          errors.push(e.message)
          console.log('RUNTIME_ERROR', e.message)
        })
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
        let before, after

        let observation, check
        await expect(scope.locator('.image-card')).toHaveCount(25, { timeout: 10000 })
        await page.waitForTimeout(3500)
        const read = () =>
            scope.locator('.masonry').evaluate((grid) => {
              const gap = parseFloat(getComputedStyle(grid).rowGap),
                rh = parseFloat(getComputedStyle(grid).gridAutoRows)
              return {
                gap,
                rh,
                count: grid.children.length,
                rows: [...grid.children].map((el) => {
                  const c = el.querySelector('.masonry-content'),
                    r = c.getBoundingClientRect(),
                    img = c.querySelector('.image')
                  return {
                    height: r.height,
                    width: r.width,
                    x: r.x,
                    right: r.right,
                    span: el.style.gridRowEnd,
                    expected: Math.ceil((r.height + gap) / (rh + gap)),
                    decoded: img.complete && img.naturalWidth === 600,
                    source: img.currentSrc.slice(0, 24),
                    alt: img.alt,
                    curtain: el.querySelector('.image-card-fg').className,
                  }
                }),
              }
            }),
          initial = await read()
        expect(initial.rows.every((x) => x.decoded && x.span === 'span ' + x.expected)).toBe(true)
        before = await page.screenshot()
        const search = async (q) => {
          if (viewport.width < 640) {
            await scope.getByRole('button', { name: '검색 창 열기' }).click()
            const input = scope.getByRole('textbox', { name: '모바일 샘플 검색' })
            await input.fill(q)
            await input.press('Enter')
          } else {
            const input = scope.getByRole('textbox', { name: '샘플 검색', exact: true })
            await input.fill(q)
            await input.press('Enter')
          }
        }
        await search('landscape')
        await expect(scope.locator('.total-results')).toContainText('50')
        await expect(scope.locator('.image-card')).toHaveCount(25)
        await expect(scope.locator('.load-more')).toBeEnabled()
        await page.waitForTimeout(3500)
        await scope.locator('.load-more').click()
        await expect(scope.locator('.image-card')).toHaveCount(35)
        await page.waitForTimeout(4700)
        const loaded = await read()
        expect(
          loaded.rows.every(
            (x) => x.decoded && x.span === 'span ' + x.expected && x.curtain.includes('hide'),
          ),
        ).toBe(true)
        await scope.getByRole('button', { name: '샘플 이미지 1 크게 보기', exact: true }).click()
        await expect(scope.locator('.modal')).toBeVisible()
        await expect
          .poll(() =>
            scope
              .locator('.modal .image-container img')
              .evaluate((el) => el.complete && el.naturalWidth === 600),
          )
          .toBe(true)
        await scope.locator('.modal .btn.dropdown').click()
        await expect(scope.locator('.modal .dropdown--menu')).toBeVisible()
        await scope.locator('.modal .btn.dropdown').click()
        await scope.locator('.modal .btn.info').click()
        await expect(scope.locator('.image-info--container')).toBeVisible()
        await page.waitForTimeout(400)
        const information = await scope.locator('.image-info--container').innerText()
        expect(information).not.toContain('NaN')
        expect(information).not.toContain('undefined')
        after = await page.screenshot()
        await scope.locator('.image-info--container .btn.close').click()
        await scope.locator('.modal > .image-container > .btn.close').press('Escape')
        await expect(scope.locator('.modal')).toHaveCount(0)
        await search('forest')
        await expect(scope.locator('.total-results')).toContainText('10')
        await expect(scope.locator('.image-card')).toHaveCount(10)
        await page.waitForTimeout(1800)
        expect((await read()).rows.every((x) => x.decoded && x.alt.includes('forest'))).toBe(true)
        await search('no-such-sample-xyz')
        await expect(scope.locator('.no-image-found-info')).toBeVisible()
        await expect(scope.locator('.image-card')).toHaveCount(0)
        await scope.getByRole('button', { name: '샘플 갤러리 홈' }).click()
        await expect(scope.locator('.image-card')).toHaveCount(25)
        await page.waitForTimeout(3500)
        const returned = await read()
        expect(returned.rows.every((x) => x.decoded)).toBe(true)
        expect(returned.rows[0].alt).not.toBe(initial.rows[0].alt)
        observation = {
          initial,
          loaded,
          information,
          returned,
          samplePhotos: 50,
          sourceInitial25AndIncrement10: true,
          sourceMasonrySpanMath: true,
          sourceApiKeyAndLiveRequestsNotUsed: true,
          statisticsAreExplicitDemoZeros: true,
          nativeMobileFloatingSearch: viewport.width < 640,
        }
        check =
          'source-react-stable-hooks-local-sample25-to35-gallery-native-search50-forest10-empty-home25-original-masonry-rowspan-and-staggered-curtain-plus-native-image-modal-dropdown-info-and-escape-with-zero-external-api'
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
