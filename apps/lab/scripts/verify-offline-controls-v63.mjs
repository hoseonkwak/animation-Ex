/* global console, document, innerWidth, getComputedStyle, pointer, trail, window */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5329)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V63_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v63-preview'),
  catalog = JSON.parse(await readFile(stage + '/catalog.json'))
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const report = {
  checkedAt: new Date().toISOString(),
  basis:
    'source-bound-original-svg-filter-timeline-card-flip-and-download-with-official-local-gsap',
  networkPolicy: {
    allowedOrigin: origin,
    allowedMethods: ['GET', 'HEAD'],
    allOtherNetworkBlocked: true,
  },
  metadataContracts: await auditOfflineControlsMetadata(stage, catalog, plans),
  complete: false,
  items: [],
}
const acquisition = JSON.parse(await readFile('docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json'))
report.artifactContracts = []
for (const plan of plans) {
  const item = catalog[plan.slug],
    source = acquisition.items.find((x) => x.slug === plan.slug)
  expect(hash(JSON.stringify(source.files.map(({ path, sha256 }) => ({ path, sha256 }))))).toBe(
    plan.sourceSignature,
  )
  for (const file of source.files)
    expect(
      hash(
        await readFile(
          'apps/lab/.wrangler/self-hosted-raw-pilot/' + plan.slug + '/files' + file.path,
        ),
      ),
    ).toBe(file.sha256)
  for (const file of item.hashes) {
    const bytes = await readFile(stage + '/runtime/' + plan.slug + '/' + item.version + file.path)
    expect(hash(bytes)).toBe(file.sha256)
    expect(bytes.byteLength).toBe(file.bytes)
  }
  report.artifactContracts.push({
    slug: plan.slug,
    sourceSignature: plan.sourceSignature,
    version: item.version,
    artifactSha256: hash(JSON.stringify(item.hashes)),
    rawFiles: source.files.length,
    packagedFiles: item.hashes.length,
    passed: true,
  })
}
const browser = await chromium.launch()
async function geometry(page, row) {
  const scope = page.frameLocator('iframe'),
    selectors = (
      plans.find((p) => p.slug === row.slug).offlineControlsRepairV15 ??
      plans.find((p) => p.slug === row.slug).offlineControlsRepairV46
    ).geometrySelectors
  return await scope.locator('body').evaluate((body, selectors) => {
    const candidates = selectors.flatMap((selector) =>
      Array.from(document.querySelectorAll(selector)).map((el) => {
        const style = getComputedStyle(el),
          b = el.getBoundingClientRect()
        let effectiveOpacity = 1
        for (let cursor = el; cursor; cursor = cursor.parentElement)
          effectiveOpacity *= +getComputedStyle(cursor).opacity
        return {
          selector,
          display: style.display,
          visibility: style.visibility,
          opacity: style.opacity,
          effectiveOpacity,
          x: b.x,
          y: b.y,
          width: b.width,
          height: b.height,
          right: b.right,
          bottom: b.bottom,
        }
      }),
    )
    const visible = (b) =>
      b.width > 1 &&
      b.height > 1 &&
      b.display !== 'none' &&
      b.visibility !== 'hidden' &&
      b.effectiveOpacity > 0
    return {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: body.scrollWidth,
      viewport: innerWidth,
      controls: candidates.filter(visible),
      hiddenControls: candidates
        .filter((b) => !visible(b))
        .map((b) => ({
          ...b,
          reason: b.effectiveOpacity === 0 ? 'ancestor-opacity-zero' : 'no-visible-box',
        })),
    }
  }, selectors)
}

const capture = async (page, row) => {
  await page.waitForTimeout(320)
  row.afterCaptureSha256 = hash(await page.locator('iframe').screenshot())
  row.geometryCheckpoints ??= []
  row.geometryCheckpoints.push(await geometry(page, row))
}

async function behavior(scope, page, row) {
  const $ = (s) => scope.locator(s),
    ghost = row.slug.includes('kef')
  row.assertions = []
  const pixels = () =>
    $('canvas').evaluate((canvas, blackOnly) => {
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let count = 0,
        x = 0,
        y = 0
      for (let i = 0; i < data.length; i += 4)
        if (data[i + 3] > 180 && (!blackOnly || data[i] + data[i + 1] + data[i + 2] < 60)) {
          const n = i / 4
          count++
          x += n % canvas.width
          y += Math.floor(n / canvas.width)
        }
      return {
        count,
        x: x / Math.max(1, count),
        y: y / Math.max(1, count),
        width: canvas.width,
        height: canvas.height,
      }
    }, ghost)
  const targets = (
      ghost
        ? [
            { x: 5, y: row.height / 2 },
            { x: row.width - 5, y: row.height / 2 },
            { x: 5, y: row.height / 2 },
          ]
        : [
            { x: row.width * 0.22, y: row.height * 0.3 },
            { x: row.width * 0.78, y: row.height * 0.7 },
            { x: row.width * 0.3, y: row.height * 0.65 },
          ]
    ).map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) })),
    samples = [],
    eyeOffsets = []
  for (const target of targets) {
    await page.mouse.move(target.x, target.y, { steps: 12 })
    await page.waitForTimeout(ghost ? 220 : 1200)
    if (!ghost)
      await expect
        .poll(
          async () =>
            await $('canvas').evaluate(
              (_, target) =>
                Math.max(Math.abs(trail[0].x - target.x), Math.abs(trail[0].y - target.y)),
              target,
            ),
          { timeout: 5000 },
        )
        .toBeLessThan(6)
    const sample = await pixels()
    expect(sample.count).toBeGreaterThan(30)
    samples.push(sample)
    if (ghost) {
      const snapshot = await $('canvas').evaluate(() => {
        const s = window.motionLabGhostSnapshot,
          descriptor = Object.getOwnPropertyDescriptor(window, 'motionLabGhostSnapshot')
        return {
          ...s,
          readOnlyGetter: !!descriptor.get && !descriptor.set && !descriptor.configurable,
          scalarCopiesFrozen:
            Object.isFrozen(s) &&
            Object.isFrozen(s.mouse) &&
            Object.isFrozen(s.ghosts) &&
            s.ghosts.every(
              (g) =>
                Object.isFrozen(g) &&
                Object.isFrozen(g.eyes) &&
                g.eyes.every((e) => Object.isFrozen(e)),
            ),
        }
      })
      expect(snapshot.readOnlyGetter).toBe(true)
      expect(snapshot.scalarCopiesFrozen).toBe(true)
      expect(snapshot.mouse).toEqual(target)
      expect(snapshot.ghosts.length).toBe(Math.round((row.width + row.height) / 200))
      let totalOffset = 0,
        eyeCount = 0
      for (const g of snapshot.ghosts) {
        expect(g.eyes.length).toBe(2)
        for (const eye of g.eyes) {
          const ex = eye.irisX - eye.x,
            ey = eye.irisY - eye.y,
            dx = target.x - g.x,
            dy = target.y - g.y
          expect(Math.hypot(ex, ey)).toBeCloseTo(20, 4)
          expect((ex * dx + ey * dy) / (20 * Math.hypot(dx, dy))).toBeGreaterThan(0.9999)
          totalOffset += ex
          eyeCount++
        }
      }
      eyeOffsets.push(totalOffset / eyeCount)
      row.assertions.push({
        nativePointerTarget: target,
        originalSourceSnapshot: snapshot,
        allEyeVectorsRadius20PointTowardNativePointer: true,
        canvasPixels: sample,
      })
      row.observationMethod =
        'Explicit new read-only recursively frozen scalar-copy getter reads original source instance only; no original instance/clock/RNG/action mutation. Previous unstable occlusion-sensitive centroid failure report retained.'
    } else {
      const state = await $('canvas').evaluate(() => ({
        pointer: { x: pointer.x, y: pointer.y },
        head: { x: trail[0].x, y: trail[0].y },
        points: trail.length,
      }))
      expect(state.points).toBe(40)
      expect(state.pointer).toEqual(target)
      expect(Math.abs(state.head.x - target.x)).toBeLessThan(8)
      expect(Math.abs(state.head.y - target.y)).toBeLessThan(8)
      row.assertions.push({ nativePointerTarget: target, state, pixels: sample })
    }
    await capture(page, row)
  }
  if (ghost) {
    expect(eyeOffsets[1]).toBeGreaterThan(eyeOffsets[0] + 5)
    expect(eyeOffsets[1]).toBeGreaterThan(eyeOffsets[2] + 5)
    row.assertions.push({ originalIrisRelativeXLeftRightLeft: eyeOffsets })
  } else {
    expect(samples[1].x).toBeGreaterThan(samples[0].x + Math.min(30, row.width * 0.05))
    expect(samples[1].y).toBeGreaterThan(samples[0].y + Math.min(30, row.height * 0.05))
    row.assertions.push({
      pixelMetricBasis:
        'Original source stroke reaches 400px and clips to the source canvas on mobile; exact source pointer/head convergence plus directional source pixels are required.',
    })
  }
  row.check = ghost
    ? 'original-canvas-ghost-native-pointer-left-right-left-readonly-original-instance-scalar-snapshot-every-eye-vector20-aligned-with-pointer-and-actual-canvas-png-change-no-clock-rng-action-mutation'
    : 'original-canvas-forty-point-spring-gradient-trail-native-pointer-three-targets-exact-source-pointer-head-convergence-poll-and-real-source-pixel-centroid-direction-change'
}

async function verify(plan, run, viewport) {
  const item = catalog[plan.slug],
    page = await browser.newPage({ viewport }),
    row = {
      slug: plan.slug,
      version: item.version,
      sourceSignature: item.reconstruction.sourceSignature,
      artifactSha256: hash(JSON.stringify(item.hashes)),
      ...viewport,
      run,
      pointerDevice: 'mouse',
      errors: [],
      blockedRequests: [],
      passed: false,
    }
  page.setDefaultTimeout(6000)
  page.on('pageerror', (error) => row.errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') row.errors.push(message.text())
  })
  page.on('response', (response) => {
    if (response.url().endsWith('/index.html'))
      row.contentSecurityPolicy = response.headers()['content-security-policy']
    if (response.status() >= 400)
      row.errors.push('HTTP_' + response.status() + ': ' + response.url())
  })
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (
      url.protocol === 'data:' ||
      (url.origin === origin && ['GET', 'HEAD'].includes(route.request().method()))
    )
      return route.continue()
    row.blockedRequests.push(url.href)
    return route.abort()
  })
  try {
    await page.goto(origin + '/__verify__')
    const url = origin + `/runtime/${plan.slug}/${item.version}/index.html`
    await page.locator('iframe').evaluate((element, url) => (element.src = url), url)
    const frame = await (await page.locator('iframe').elementHandle()).contentFrame()
    await frame.waitForURL(url, { waitUntil: 'load' })
    const scope = page.frameLocator('iframe')
    row.sandbox = await page.locator('iframe').getAttribute('sandbox')
    row.firstCaptureSha256 = hash(await page.locator('iframe').screenshot())
    row.geometryBefore = await geometry(page, row)
    await behavior(scope, page, row)
    row.afterCaptureSha256 ??= hash(await page.locator('iframe').screenshot())
    row.surface = await scope.locator('body').evaluate((body) => ({
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: body.scrollWidth,
      viewport: innerWidth,
      bodyOverflowX: getComputedStyle(body).overflowX,
      htmlOverflowX: getComputedStyle(document.documentElement).overflowX,
    }))
    row.geometry = await geometry(page, row)
    const geometries = [row.geometryBefore, ...(row.geometryCheckpoints ?? []), row.geometry]
    row.overflow = geometries.some(
      (g) =>
        g.documentWidth > viewport.width + 2 ||
        g.bodyWidth > viewport.width + 2 ||
        g.controls.some((b) => b.x < -2 || b.right > viewport.width + 2),
    )
    row.passed =
      row.sandbox === 'allow-scripts' &&
      !row.errors.length &&
      !row.blockedRequests.length &&
      !row.overflow &&
      !!row.contentSecurityPolicy &&
      !row.contentSecurityPolicy.includes("'unsafe-eval'") &&
      row.firstCaptureSha256 !== row.afterCaptureSha256
  } catch (error) {
    row.failureCode = error.message.split('\n').slice(0, 6).join(' ')
  } finally {
    await page.close()
  }
  report.items.push(row)
  console.log(
    plan.slug,
    run,
    viewport.width,
    row.passed ? 'PASS' : 'FAIL',
    row.failureCode ?? '',
    row.errors[0] ?? '',
  )
}
try {
  const tasks = []
  for (let run = 1; run <= 2; run++)
    for (const plan of plans)
      for (const viewport of [
        { width: 1280, height: 800 },
        { width: 390, height: 844 },
      ])
        tasks.push({ plan, run, viewport })
  let cursor = 0
  const worker = async () => {
    while (cursor < tasks.length) {
      const task = tasks[cursor++]
      await verify(task.plan, task.run, task.viewport)
    }
  }
  await Promise.all([worker(), worker()])
  report.complete = true
  report.passed = report.items.filter((item) => item.passed).length
  await writeFile(
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V63' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V63:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
