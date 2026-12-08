import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { createHash } from 'node:crypto'
import { reconstructionActivityPassed } from './reconstruction-activity.mjs'
import { assertDeployableFiles } from './deployable-assets.mjs'
import { atomicJson } from './atomic-json.mjs'
import { synchronizeAutoplayVideos, mediaCapturesMatch } from './preview-media.mjs'
import {
  stageDirectory as stage,
  releaseReportPath as reportPath,
  fullCatalog,
  reconstructionMode,
} from './self-hosted-paths.mjs'
const catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
const clockMode = process.env.VERIFY_CLOCK_MODE ?? 'fast-forward'
if (!['fast-forward', 'frame-stepped'].includes(clockMode)) throw new Error('INVALID_CLOCK_MODE')
const advanceClock = (page, time) =>
  clockMode === 'frame-stepped' ? page.clock.runFor(time) : page.clock.fastForward(time)
const browser = await chromium.launch()
const report = {
  checkedAt: new Date().toISOString(),
  validator: reconstructionMode
    ? 'reconstruction-dual-viewport-activity-v8'
    : fullCatalog
      ? 'packaged-sandbox-settled-resources-and-dual-frame-v6'
      : 'packaged-sandbox-and-official-live-view-v1',
  complete: false,
  items: [],
}
if (process.env.VERIFY_SLUGS || fullCatalog) {
  try {
    const previous = JSON.parse(await readFile(reportPath, 'utf8'))
    report.items = previous.items
      .filter((item) => !process.env.VERIFY_SLUGS?.split(',').includes(item.slug))
      .map((item) => ({ ...item, validator: item.validator ?? previous.validator }))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}
let writes = Promise.resolve()
const persist = () => {
  writes = writes.then(async () => {
    await atomicJson(reportPath, report)
  })
  return writes
}
const referenceSlots = new Map()
const blockedReferenceOrigins = new Set()
async function referenceTurn(url) {
  const origin = new URL(url).origin
  if (blockedReferenceOrigins.has(origin)) throw new Error('REFERENCE_ORIGIN_ACCESS_STOPPED')
  if (new URL(url).hostname !== 'cdpn.io') return
  const next = Math.max(Date.now(), referenceSlots.get(origin) ?? 0)
  referenceSlots.set(origin, next + 550)
  await new Promise((resolve) => setTimeout(resolve, Math.max(0, next - Date.now())))
  if (blockedReferenceOrigins.has(origin)) throw new Error('REFERENCE_ORIGIN_ACCESS_STOPPED')
}
const codepenHost = (host) =>
  /(^|\.)(codepen\.io|cdpn\.io|codepen\.dev|codepenusercontent\.com|pens\.io)$/.test(host)
try {
  const entries = Object.entries(catalog).filter(([slug, item]) => {
    if (process.env.VERIFY_SLUGS && !process.env.VERIFY_SLUGS.split(',').includes(slug))
      return false
    const prior = report.items.find(
      (proof) =>
        proof.slug === slug &&
        proof.version === item.version &&
        proof.artifactSha256 ===
          createHash('sha256').update(JSON.stringify(item.hashes)).digest('hex'),
    )
    return (
      !prior ||
      prior.entryComplete === false ||
      (reconstructionMode && prior.validator !== report.validator) ||
      (['mobile-horizontal-pan-v1', 'all-width-horizontal-pan-v1'].includes(
        item.provenance.responsiveRepair?.strategy,
      ) &&
        prior.panValidator !== 'native-pan-settled-end-frame-v2') ||
      (item.referenceFrame && prior.validator !== report.validator)
    )
  })
  let cursor = 0
  const concurrency = fullCatalog ? Number(process.env.VERIFY_CONCURRENCY ?? 6) : 1
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 8)
    throw new Error('INVALID_VERIFY_CONCURRENCY')
  async function worker() {
    while (cursor < entries.length) {
      const [slug, item] = entries[cursor++]
      report.items = report.items.filter((proof) => proof.slug !== slug)
      const penId = new URL(item.canonicalUrl).pathname.split('/').at(-1)
      const referenceUrl = item.referenceUrl ?? `https://${penId}.codepen.dev/`
      const result = {
        slug,
        validator: report.validator,
        mediaValidator: 'autoplay-loop-same-frame-v1',
        clockMode,
        version: item.version,
        artifactSha256: createHash('sha256').update(JSON.stringify(item.hashes)).digest('hex'),
        files: item.hashes,
        referenceUrl,
        ...(['mobile-horizontal-pan-v1', 'all-width-horizontal-pan-v1'].includes(
          item.provenance.responsiveRepair?.strategy,
        )
          ? { panValidator: 'native-pan-settled-end-frame-v2' }
          : {}),
        ...(reconstructionMode
          ? { reconstruction: item.reconstruction, referenceComparison: 'not-verified' }
          : {}),
        runtime: 'failed',
        visual: 'not-tested',
        views: [],
        entryComplete: false,
      }
      report.items.push(result)
      try {
        await assertDeployableFiles(path.join(stage, 'runtime', slug, item.version), item.hashes)
      } catch (error) {
        result.failureCode = error.message
        result.validationBlockedBeforeExecution = true
        result.entryComplete = true
        await persist()
        continue
      }
      const context = await browser.newContext()
      let referenceDocument = null
      let timedOut = false
      const deadline = fullCatalog
        ? setTimeout(() => {
            timedOut = true
            void context.close()
          }, 120000)
        : null
      context.setDefaultTimeout(30000)
      try {
        await context.addInitScript(() => {
          let seed = 42
          Math.random = () => {
            seed = (seed * 1664525 + 1013904223) >>> 0
            return seed / 4294967296
          }
        })
        for (const viewport of [
          { width: 1280, height: 800 },
          { width: 390, height: 844 },
        ]) {
          const capture = async (original) => {
            const page = await context.newPage({ viewport })
            await page.setViewportSize(viewport)
            if (fullCatalog) {
              await page.clock.install({ time: new Date('2026-12-03T00:00:00.000Z') })
              await page.clock.pauseAt(new Date('2026-12-03T00:00:01.000Z'))
            }
            const errors = []
            const mediaFrames = {}
            const blocked = []
            if (!original)
              await page.route('**/*', async (route) => {
                if (
                  !['GET', 'HEAD'].includes(route.request().method()) ||
                  codepenHost(new URL(route.request().url()).hostname)
                ) {
                  blocked.push(route.request().url())
                  await route.abort()
                } else await route.continue()
              })
            page.on('pageerror', (error) => errors.push(error.message))
            page.on('response', (r) => {
              if (r.status() >= 400) errors.push(`HTTP_${r.status()}: ${r.url()}`)
            })
            page.on('console', (m) => {
              if (m.type() === 'error') errors.push(m.text().slice(0, 300))
            })
            if (original) {
              if (referenceDocument) {
                await page.route(
                  (url) => url.href === referenceDocument.url,
                  (route) =>
                    route.fulfill({
                      status: 200,
                      headers: referenceDocument.headers,
                      body: referenceDocument.body,
                    }),
                )
              } else await referenceTurn(referenceUrl)
              const response = await page.goto(referenceDocument?.url ?? referenceUrl, {
                waitUntil: 'domcontentloaded',
              })
              if ([403, 429].includes(response.status())) {
                blockedReferenceOrigins.add(new URL(referenceUrl).origin)
                throw new Error('REFERENCE_ACCESS_DENIED_' + response.status())
              }
              if (fullCatalog && item.referenceFrame && !referenceDocument && response.ok()) {
                const body = await response.body()
                const headers = {}
                for (const key of [
                  'content-type',
                  'content-security-policy',
                  'permissions-policy',
                  'referrer-policy',
                  'x-content-type-options',
                  'cross-origin-opener-policy',
                  'cross-origin-embedder-policy',
                  'cross-origin-resource-policy',
                ]) {
                  if (response.headers()[key]) headers[key] = response.headers()[key]
                }
                referenceDocument = { url: response.url(), body, headers }
                result.referenceDocument = {
                  url: response.url(),
                  sha256: createHash('sha256').update(body).digest('hex'),
                  bytes: body.length,
                  method: 'live-public-document-replayed-for-mobile',
                }
              }
            } else {
              await page.goto('http://127.0.0.1:5175/__verify__')
              await page.locator('iframe').evaluate((frame, url) => {
                frame.src = url
              }, `http://127.0.0.1:5175/runtime/${slug}/${item.version}/index.html`)
            }
            const scope = original
              ? item.referenceFrame
                ? page.frameLocator(item.referenceFrame)
                : page
              : page.frameLocator('iframe')
            if (original && item.referenceFrame) {
              const referenceFrame = page.locator(item.referenceFrame)
              await referenceFrame.waitFor({ state: 'attached' })
              await referenceFrame.evaluate((frame, size) => {
                frame.style.setProperty('width', size.width + 'px', 'important')
                frame.style.setProperty('height', size.height + 'px', 'important')
                frame.style.setProperty('max-height', 'none', 'important')
                frame.style.setProperty('max-width', 'none', 'important')
                frame.style.setProperty('border', '0', 'important')
              }, viewport)
              const bounds = await referenceFrame.boundingBox()
              await referenceFrame.evaluate((frame, rectangle) => {
                frame.style.position = 'relative'
                frame.style.left = Math.floor(rectangle.x) - rectangle.x + 'px'
                frame.style.top = Math.floor(rectangle.y) - rectangle.y + 'px'
              }, bounds)
              await page.setViewportSize({
                width: viewport.width,
                height: viewport.height + Math.ceil(bounds.y),
              })
              const dimensions = await referenceFrame.evaluate((frame) => ({
                width: frame.clientWidth,
                height: frame.clientHeight,
              }))
              if (dimensions.width !== viewport.width || dimensions.height !== viewport.height)
                throw new Error('REFERENCE_VIEWPORT_MISMATCH')
            }
            await scope.locator('body').waitFor({ state: 'attached' })
            const synchronizeCss = async (time) => {
              if (!fullCatalog) return
              await scope.locator('body').evaluate((_, milliseconds) => {
                for (const animation of document.getAnimations()) {
                  // Scroll-driven timelines use CSSUnitValue, not milliseconds.
                  if (
                    animation instanceof CSSAnimation &&
                    (typeof animation.currentTime === 'number' || animation.currentTime === null)
                  ) {
                    animation.pause()
                    animation.currentTime = milliseconds
                  }
                }
              }, time)
            }
            if (fullCatalog) {
              await page.waitForLoadState('networkidle', { timeout: 30000 })
              await scope.locator('body').evaluate(() => document.fonts.ready.then(() => true))
              await advanceClock(page, 2500)
            } else await page.waitForTimeout(2500)
            const settle = async (time) => {
              if (!fullCatalog) return
              await synchronizeCss(time)
              const broken = await scope.locator('body').evaluate(async () => {
                void document.body.getBoundingClientRect()
                await document.fonts.ready
                const visible = [...document.images].filter((image) => {
                  const rect = image.getBoundingClientRect()
                  return (
                    (image.currentSrc || image.getAttribute('src')) &&
                    rect.width > 0 &&
                    rect.height > 0 &&
                    rect.top < innerHeight &&
                    rect.bottom > 0 &&
                    rect.left < innerWidth &&
                    rect.right > 0
                  )
                })
                await Promise.allSettled(visible.map((image) => image.decode()))
                return visible
                  .filter((image) => image.complete && image.naturalWidth === 0)
                  .map((image) => image.currentSrc || image.src)
              })
              for (const url of broken) errors.push('IMAGE_DECODE_FAILED: ' + url)
              await page.waitForLoadState('networkidle', { timeout: 30000 })
              mediaFrames[time] = await scope
                .locator('body')
                .evaluate(synchronizeAutoplayVideos, time)
            }
            await settle(2500)
            if (fullCatalog) {
              await advanceClock(page, 32)
              await settle(2500)
            }
            const content = await scope.locator('body').evaluate(() => ({
              children: document.body.children.length,
              text: document.body.innerText.slice(0, 200),
              overflow: document.documentElement.scrollWidth > innerWidth + 2,
              clippedBySource: [
                getComputedStyle(document.documentElement).overflowX,
                getComputedStyle(document.body).overflowX,
              ].some((value) => ['clip', 'hidden'].includes(value)),
            }))
            await synchronizeCss(2500)
            const originalSurface =
              original && item.referenceFrame ? page.locator(item.referenceFrame) : page
            const first = original
              ? await originalSurface.screenshot({ timeout: 30000 })
              : await page.locator('iframe').screenshot({ timeout: 30000 })
            if (fullCatalog) await advanceClock(page, 500)
            else await page.waitForTimeout(500)
            await synchronizeCss(3000)
            await settle(3000)
            const second = original
              ? await originalSurface.screenshot({ timeout: 30000 })
              : await page.locator('iframe').screenshot({ timeout: 30000 })
            let horizontalPan = null
            let pannedBytes = null
            if (
              viewport.width === 390 &&
              ['mobile-horizontal-pan-v1', 'all-width-horizontal-pan-v1'].includes(
                item.provenance.responsiveRepair?.strategy,
              )
            ) {
              horizontalPan = await scope.locator('body').evaluate((body, original) => {
                const scroller = original ? document.scrollingElement : body
                const maximum = scroller.scrollWidth - scroller.clientWidth
                const before = scroller.scrollLeft
                scroller.scrollLeft = maximum
                return { maximum, before, after: scroller.scrollLeft }
              }, original)
              if (horizontalPan.maximum > 2) {
                if (horizontalPan.after <= horizontalPan.before)
                  errors.push('HORIZONTAL_PAN_NOT_WORKING')
                if (fullCatalog) await advanceClock(page, 32)
                else await page.waitForTimeout(32)
                await synchronizeCss(3000)
                await settle(3000)
                pannedBytes = original
                  ? await originalSurface.screenshot()
                  : await page.locator('iframe').screenshot()
              }
            }
            let interaction = 'not-applicable'
            if (slug === 'bulk-01m6n39yq3hceq7ajctb3yv4cm') {
              const toggle = scope.getByRole('switch')
              const before = await toggle.isChecked()
              await scope.locator('label.switch').click()
              if (fullCatalog) await advanceClock(page, 750)
              else await page.waitForTimeout(750)
              const after = await toggle.isChecked()
              interaction = before !== after ? 'passed' : 'failed'
              if (interaction === 'failed') errors.push('SWITCH_DID_NOT_CHANGE')
            }
            if (slug === 'bulk-01m6n39xk7gatbnh58nn7pxzea') {
              const toggle = scope.getByRole('switch')
              const before = await toggle.isChecked()
              await scope.locator('label.morph-toggle').click()
              interaction = (await toggle.isChecked()) !== before ? 'passed' : 'failed'
              if (interaction === 'failed') errors.push('MORPH_DID_NOT_CHANGE')
            }
            if (slug === 'bulk-01m6n3abcr25jbxgwkr5nnxakx') {
              await scope.locator('label[for="option-1"]').click()
              interaction = (await scope.locator('#option-1').isChecked()) ? 'passed' : 'failed'
              if (interaction === 'failed') errors.push('RADIO_DID_NOT_CHANGE')
            }
            if (
              ['bulk-01m6n39z35d5myxhfy1zfc0wm9', 'bulk-01m6n3a36jehzat4cv2qg3yza1'].includes(slug)
            ) {
              await scope.locator('button').first().hover()
              if (fullCatalog) await advanceClock(page, 600)
              else await page.waitForTimeout(600)
              const hoverImage = original
                ? await originalSurface.screenshot()
                : await page.locator('iframe').screenshot()
              interaction = !first.equals(hoverImage) ? 'passed' : 'failed'
              if (interaction === 'failed') errors.push('HOVER_DID_NOT_CHANGE')
            }
            let interactionBytes = null
            let scrollEvidence = null
            let scrollBytes = null
            if (reconstructionMode) {
              const beforeCount = errors.length
              const targets = scope.locator(
                'button, a[href^="#"], input[type="checkbox"], label, canvas, img, [class*="card"], [class*="item"]',
              )
              interaction = 'no-actionable-target'
              for (let i = 0; i < Math.min(await targets.count(), 8); i++) {
                const target = targets.nth(i)
                if (!(await target.isVisible())) continue
                try {
                  await target.hover({ timeout: 1500 })
                  if (
                    await target.evaluate((e) =>
                      e.matches('button, a, input[type="checkbox"], label, canvas'),
                    )
                  )
                    await target.click({ timeout: 1500 })
                  interaction = 'observed-input-probe'
                  break
                } catch {
                  interaction = 'no-actionable-target'
                }
              }
              if (fullCatalog) await advanceClock(page, 500)
              else await page.waitForTimeout(500)
              await settle(3500)
              interactionBytes = await page.locator('iframe').screenshot()
              const styles = await scope.locator('body').evaluate((body) =>
                [...body.querySelectorAll('*')].slice(0, 500).map((e) => {
                  const c = getComputedStyle(e)
                  return [c.transform, c.opacity, c.clipPath, c.filter, c.backgroundPosition].join(
                    '|',
                  )
                }),
              )
              const scroll = await scope.locator('body').evaluate((body) => {
                const root = document.scrollingElement
                const scroller = root && root.scrollHeight > root.clientHeight + 2 ? root : body
                const before = scroller.scrollTop
                scroller.scrollTop = Math.min(
                  scroller.scrollHeight - scroller.clientHeight,
                  Math.max(innerHeight * 0.75, (scroller.scrollHeight - scroller.clientHeight) / 2),
                )
                return { before, after: scroller.scrollTop }
              })
              if (fullCatalog) await advanceClock(page, 500)
              await settle(4000)
              const afterStyles = await scope.locator('body').evaluate((body) =>
                [...body.querySelectorAll('*')].slice(0, 500).map((e) => {
                  const c = getComputedStyle(e)
                  return [c.transform, c.opacity, c.clipPath, c.filter, c.backgroundPosition].join(
                    '|',
                  )
                }),
              )
              scrollEvidence = {
                ...scroll,
                changedStyles: styles.filter((value, index) => afterStyles[index] !== value).length,
              }
              scrollBytes = await page.locator('iframe').screenshot()
              if (errors.length !== beforeCount) interaction = 'failed'
            }
            const folder = path.join(stage, 'evidence', slug)
            await mkdir(folder, { recursive: true })
            await writeFile(
              path.join(folder, `${original ? 'original' : 'local'}-${viewport.width}.png`),
              first,
            )
            if (reconstructionMode) {
              await writeFile(path.join(folder, `local-second-${viewport.width}.png`), second)
              if (interactionBytes)
                await writeFile(
                  path.join(folder, `local-input-${viewport.width}.png`),
                  interactionBytes,
                )
            }
            if (scrollBytes)
              await writeFile(path.join(folder, `local-scroll-${viewport.width}.png`), scrollBytes)
            if (pannedBytes)
              await writeFile(
                path.join(folder, `${original ? 'original' : 'local'}-pan-${viewport.width}.png`),
                pannedBytes,
              )
            await page.close()
            return {
              bytes: first,
              secondBytes: second,
              interactionBytes,
              scrollEvidence,
              scrollBytes,
              horizontalPan,
              mediaFrames,
              pannedBytes,
              motion: !first.equals(second),
              errors: [...new Set(errors)],
              blocked,
              content,
              interaction,
            }
          }
          const local = await capture(false)
          const original = item.referenceUnavailable ? null : await capture(true)
          const a = PNG.sync.read(local.bytes),
            b = original ? PNG.sync.read(original.bytes) : null
          const a2 = PNG.sync.read(local.secondBytes),
            b2 = original ? PNG.sync.read(original.secondBytes) : null
          let foregroundPixels = 0
          for (let index = 0; index < a.data.length && foregroundPixels < 32; index += 4) {
            if (
              Math.abs(a.data[index] - a.data[0]) +
                Math.abs(a.data[index + 1] - a.data[1]) +
                Math.abs(a.data[index + 2] - a.data[2]) >
              24
            )
              foregroundPixels++
          }
          const contentRendered =
            local.content.text.trim().length > 0 || foregroundPixels >= 32 || local.motion
          const firstRatio = b
            ? pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.15 }) /
              (a.width * a.height)
            : null
          const secondRatio = b2
            ? pixelmatch(a2.data, b2.data, null, a2.width, a2.height, { threshold: 0.15 }) /
              (a2.width * a2.height)
            : null
          let panRatio = null
          if (local.pannedBytes && original?.pannedBytes) {
            const panned = PNG.sync.read(local.pannedBytes),
              reference = PNG.sync.read(original.pannedBytes)
            panRatio =
              pixelmatch(panned.data, reference.data, null, panned.width, panned.height, {
                threshold: 0.15,
              }) /
              (panned.width * panned.height)
          }
          const panMatches =
            !local.horizontalPan ||
            (!!local.pannedBytes === !!original?.pannedBytes &&
              (panRatio === null || panRatio <= 0.05))
          const ratio = original ? Math.max(firstRatio, secondRatio, panRatio ?? 0) : null
          const mediaMatched =
            !!original && mediaCapturesMatch(local.mediaFrames, original.mediaFrames)
          const activity =
            pixelmatch(a.data, a2.data, null, a.width, a.height, { threshold: 0.15 }) /
            (a.width * a.height)
          const inputActivity = local.interactionBytes
            ? pixelmatch(
                a2.data,
                PNG.sync.read(local.interactionBytes).data,
                null,
                a.width,
                a.height,
                { threshold: 0.15 },
              ) /
              (a.width * a.height)
            : 0
          const scrollActivity =
            local.scrollBytes && local.interactionBytes
              ? pixelmatch(
                  PNG.sync.read(local.interactionBytes).data,
                  PNG.sync.read(local.scrollBytes).data,
                  null,
                  a.width,
                  a.height,
                  { threshold: 0.15 },
                ) /
                (a.width * a.height)
              : 0
          result.views.push({
            ...(reconstructionMode
              ? {
                  activity,
                  inputActivity,
                  activityObserved: reconstructionActivityPassed({
                    activity,
                    inputActivity,
                    interaction: local.interaction,
                    scrollActivity,
                    scrollEvidence: local.scrollEvidence,
                  }),
                  scrollActivity,
                  scrollEvidence: local.scrollEvidence,
                }
              : {}),
            ...viewport,
            mediaFrames: { local: local.mediaFrames, original: original?.mediaFrames ?? null },
            mediaMatched,
            localErrors: local.errors,
            referenceErrors: original?.errors ?? [item.referenceUnavailable],
            blockedCodepen: local.blocked,
            localContent: local.content,
            contentRendered,
            foregroundPixelsAtLeast: foregroundPixels,
            motion: local.motion,
            captureSha256: {
              ...(local.scrollBytes
                ? { localScroll: createHash('sha256').update(local.scrollBytes).digest('hex') }
                : {}),
              local: createHash('sha256').update(local.bytes).digest('hex'),
              ...(reconstructionMode
                ? {
                    localSecond: createHash('sha256').update(local.secondBytes).digest('hex'),
                    localInput: createHash('sha256').update(local.interactionBytes).digest('hex'),
                  }
                : {}),
              original: original ? createHash('sha256').update(original.bytes).digest('hex') : null,
              ...(local.pannedBytes
                ? { localPanned: createHash('sha256').update(local.pannedBytes).digest('hex') }
                : {}),
              ...(original?.pannedBytes
                ? {
                    originalPanned: createHash('sha256').update(original.pannedBytes).digest('hex'),
                  }
                : {}),
            },
            interaction: local.interaction,
            differingPixelRatio: ratio,
            differingPixelRatios: { first: firstRatio, second: secondRatio },
            ...(local.horizontalPan
              ? {
                  horizontalPan: {
                    local: local.horizontalPan,
                    original: original?.horizontalPan,
                    differingPixelRatio: panRatio,
                    passed: panMatches,
                  },
                }
              : {}),
            runtimePassed:
              local.errors.length === 0 &&
              local.blocked.length === 0 &&
              contentRendered &&
              (!local.content.overflow || local.content.clippedBySource),
            visualPassed:
              !!original &&
              original.errors.length === 0 &&
              ratio <= 0.05 &&
              panMatches &&
              mediaMatched,
          })
        }
        result.runtime =
          result.views.length === 2 && result.views.every((v) => v.runtimePassed)
            ? 'passed'
            : 'failed'
        if (reconstructionMode)
          result.reconstructionPassed =
            result.runtime === 'passed' &&
            result.views.length === 2 &&
            result.views.every((v) => v.activityObserved)
        result.visual =
          result.views.length === 2 && result.views.every((v) => v.visualPassed)
            ? 'passed'
            : reconstructionMode
              ? 'not-applicable'
              : 'review-required'
      } catch (error) {
        result.failureCode = timedOut ? 'VALIDATION_TIME_BUDGET_EXCEEDED' : error.message
      } finally {
        if (deadline) clearTimeout(deadline)
        await context.close()
      }
      result.entryComplete = true
      console.log(slug, result.runtime, result.visual)
      await persist()
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()))
} finally {
  await browser.close()
}
report.complete = true
report.passed = report.items.filter(
  (item) =>
    item.runtime === 'passed' &&
    (reconstructionMode ? item.reconstructionPassed : item.visual === 'passed'),
).length
await persist()
console.log('Release-ready:', report.passed, '/', report.items.length)
