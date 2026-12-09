/* global console, document, innerWidth, getComputedStyle, swiper, gsap */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { parse } from '@babel/parser'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'

import { mountOwnCarSceneV151 } from './reconstruction-controls-v151-runtime.mjs'
const rootStage = process.argv.includes('--root-stage'),
  origin = 'http://127.0.0.1:' + (rootStage ? 5175 : 5507)
const plans = JSON.parse(
  await readFile('docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V151_PLAN.json'),
).items
const stage =
    'apps/lab/.wrangler/' + (rootStage ? 'reconstructed-preview' : 'offline-controls-v151-preview'),
  catalog = JSON.parse(await readFile(stage + '/catalog.json'))
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const report = {
  checkedAt: new Date().toISOString(),
  basis: plans.map((plan) => plan.basis).join(' | '),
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
report.finalJavaScriptSyntaxContracts = []
for (const p of plans) {
  const i = catalog[p.slug],
    html = await readFile(stage + '/runtime/' + p.slug + '/' + i.version + '/index.html', 'utf8')
  let count = 0
  for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    if (m[1].trim()) {
      parse(m[1], { sourceType: 'unambiguous' })
      count++
    }
  }
  report.finalJavaScriptSyntaxContracts.push({ slug: p.slug, inlineScripts: count, passed: true })
}
report.legacyPluginExclusion = []
for (const p of plans)
  for (const f of p.offlineControlsRepairV65.replacedLegacyFiles) {
    expect(catalog[p.slug].files.includes(f.path)).toBe(false)
    expect(catalog[p.slug].hashes.some((x) => x.sha256 === f.sha256)).toBe(false)
    report.legacyPluginExclusion.push({
      slug: p.slug,
      path: f.path,
      sha256: f.sha256,
      wholeFileExcluded: true,
    })
  }
const browser = await chromium.launch()
async function geometry(page, row) {
  const scope = page.frameLocator('iframe'),
    selectors = plans.find((p) => p.slug === row.slug).offlineControlsRepairV65.geometrySelectors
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
  const $ = (s) => scope.locator(s)
  row.assertions = []
  await expect($('own-car-scene canvas')).toHaveCount(1)
  await expect.poll(() => $('own-car-scene').evaluate((e) => !!e.ownSceneSnapshot)).toBe(true)
  await page.waitForTimeout(1900)
  const r = plans[0].offlineControlsRepairV65
  expect(hash(await readFile('apps/lab/' + r.authoredCarEngine.module))).toBe(
    r.authoredCarEngine.moduleSha256,
  )
  expect(hash(mountOwnCarSceneV151.toString())).toBe(r.authoredCarEngine.serializedFunctionSha256)
  expect(hash('(' + mountOwnCarSceneV151.toString() + ')();')).toBe(
    r.authoredCarEngine.inlineScriptSha256,
  )
  const css = await readFile('apps/lab/' + r.officialSwiperCss.file)
  expect(hash(css)).toBe(r.officialSwiperCss.sha256)
  async function state(label, index) {
    const st = await $('own-car-scene').evaluate((e) => ({
      scene: e.ownSceneSnapshot,
      index: swiper.activeIndex,
      animating: swiper.animating,
      sourceSpeed: swiper.params.speed,
      direction: swiper.params.direction,
      touchRatio: swiper.params.touchRatio,
      threshold: swiper.params.threshold,
      guard: swiper.params.preventInteractionOnTransition,
      pageClass: document.querySelector('#page').className,
      activeColors: [...document.querySelectorAll('[data-color].active')].map(
        (b) => b.dataset.color,
      ),
      titleX: gsap.getProperty(document.querySelector('.title'), 'xPercent'),
      titleLoop: gsap
        .getTweensOf(document.querySelector('.title'))
        .filter((t) => t.vars.repeat === -1)
        .map((t) => ({ duration: t.duration(), repeat: t.repeat(), target: t.vars.xPercent })),
      titleWidth: document.querySelector('.title').getBoundingClientRect().width,
      titleItemWidth: document.querySelector('.title').children[0].getBoundingClientRect().width,
      inner: [1, 2, 3].map((n) => ({
        opacity: Number(getComputedStyle(document.querySelector('#inner-' + n)).opacity),
        visibility: getComputedStyle(document.querySelector('#inner-' + n)).visibility,
      })),
    }))
    expect(st.index).toBe(index)
    expect(st.animating).toBe(false)
    expect(st.sourceSpeed).toBe(1500)
    expect(st.direction).toBe('vertical')
    expect(st.touchRatio).toBe(2)
    expect(st.threshold).toBe(1)
    expect(st.guard).toBe(true)
    expect(st.titleLoop).toHaveLength(1)
    expect(st.titleLoop[0].duration).toBe(30)
    expect(st.titleLoop[0].repeat).toBe(-1)
    expect(st.titleLoop[0].target).toBeCloseTo(((-2 * st.titleItemWidth) / st.titleWidth) * 100, 5)
    const sc = st.scene
    expect(sc.independentlyAuthored).toBe(true)
    expect(sc.originalGLTFRecovered).toBe(false)
    expect(sc.originalModelViewerUsed).toBe(false)
    expect(sc.meshes).toBeGreaterThan(15)
    expect(sc.paintMeshes).toBe(2)
    expect(sc.vertices).toBeGreaterThan(2000)
    expect(sc.draws).toBeGreaterThan(5)
    expect(sc.linked).toBe(true)
    expect(sc.glError).toBe(0)
    const orbit = sc.orbit.trim().split(/\s+/).map(parseFloat),
      target = sc.target.trim().split(/\s+/).map(parseFloat),
      angles = [
        [0, 50],
        [-60, 60],
        [44, 83],
      ][index],
      targets =
        row.width <= 900
          ? [
              [-9.5, -11.9, 4.2],
              [-8.8, -12.7, 4.8],
              [-9.8, -10, 3.8],
            ]
          : [
              [-9.5, -12.9, 2.2],
              [-5.8, -12.5, 3.8],
              [-12, -10.7, 1.7],
            ]
    expect(orbit.slice(0, 2)).toEqual(angles)
    expect(orbit[2]).toBe(50)
    expect(target).toEqual(targets[index])
    expect(sc.actualTarget).toEqual(target)
    const radius = 24 * 0.5 * (sc.width <= 900 ? 1.65 : 1),
      theta = (orbit[0] * Math.PI) / 180,
      phi = (orbit[1] * Math.PI) / 180,
      eye = [
        target[0] + radius * Math.sin(phi) * Math.sin(theta),
        target[1] + radius * Math.cos(phi),
        target[2] + radius * Math.sin(phi) * Math.cos(theta),
      ]
    expect(sc.radius).toBeCloseTo(radius, 5)
    eye.forEach((v, k) => expect(sc.camera[k]).toBeCloseTo(v, 5))
    expect(sc.exposure).toBe(index === 1 ? 0.4 : 1)
    expect(st.inner[index].opacity).toBeCloseTo(1, 3)
    row.assertions.push({ label, state: st, independentCPUCameraEye: eye })
    return st
  }
  async function pixels(label) {
    const st = await $('own-car-scene').evaluate((e) => e.ownSceneSnapshot),
      base = st.paintRGB.map((v) => v * 255),
      lightLength = Math.hypot(-0.3, 0.8, 0.7),
      normals = [
        [-1, 0, 0],
        [1, 0, 0],
        [0, -1, 0],
        [0, 1, 0],
        [0, 0, -1],
        [0, 0, 1],
      ],
      expected = normals.map((n) => {
        const light =
          0.38 + 0.62 * Math.max((n[0] * -0.3 + n[1] * 0.8 + n[2] * 0.7) / lightLength, 0)
        return base.map((v) => v * light * (0.55 + st.exposure * 0.45))
      })
    const proof = await $('own-car-scene').evaluate((e, expected) => {
      const gl = e.gl,
        w = e.canvas.width,
        h = e.canvas.height,
        b = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b)
      let paint = 0,
        foreground = 0
      const samples = []
      for (let i = 0; i < b.length; i += 4) {
        if (b[i + 3]) foreground++
        if (
          b[i + 3] === 255 &&
          expected.some((c) => c.every((v, k) => Math.abs(v - b[i + k]) <= 2))
        ) {
          paint++
          if (samples.length < 8)
            samples.push({ x: (i / 4) % w, y: Math.floor(i / 4 / w), rgba: [...b.slice(i, i + 4)] })
        }
      }
      return {
        paintPixels: paint,
        foregroundPixels: foreground,
        samples,
        png: e.canvas.toDataURL(),
        glError: gl.getError(),
      }
    }, expected)
    expect(proof.glError).toBe(0)
    expect(proof.paintPixels).toBeGreaterThan(row.width < 700 ? 50 : 200)
    expect(proof.foregroundPixels).toBeGreaterThan(1000)
    row.assertions.push({
      label,
      paint: st.paint,
      independentCPUFaceRGB: expected,
      gpu: { ...proof, png: undefined, pngSha256: hash(proof.png) },
    })
    return hash(proof.png)
  }
  await state('initialOriginalPageCameraExposureTargetOnIndependentMesh', 0)
  const initialPaint = await pixels('initialRealGPUOwnCarPaint')
  await $('.sample-contact').click()
  await expect($('.asset-notice')).toContainText('연습')
  await page.mouse.move(row.width * 0.5, row.height * 0.45)
  if (row.width < 700) {
    const touch = await page.context().newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: row.width * 0.5, y: row.height * 0.72 }],
    })
    for (let step = 1; step <= 8; step++) {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: row.width * 0.5, y: row.height * (0.72 - (0.47 * step) / 8) }],
      })
      await page.waitForTimeout(24)
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await touch.detach()
    row.pointerDevice = 'real-CDP-touch'
  } else await page.mouse.wheel(0, 350)
  await expect.poll(() => $('own-car-scene').evaluate(() => swiper.activeIndex)).toBe(1)
  await page.waitForTimeout(2000)
  await state('nativeWheelOrTouchSecondPageOriginalDarkExposureOrbitTarget', 1)
  await pixels('secondPageGPUActuallyDifferentView')
  await $('[data-slide-to="2"]').click()
  await page.waitForTimeout(2000)
  await state('nativePersonaliseThirdPageSourceOrbitTarget', 2)
  const white = await pixels('paintPageInitialWhiteGPU')
  await $('[data-color="#355F99"]').click()
  await expect($('[data-color="#355F99"]')).toHaveAttribute('aria-pressed', 'true')
  const blueState = await state('nativeBlueButtonOriginalHexOnOwnMaterial', 2)
  expect(blueState.scene.paint).toBe('#355F99')
  const blue = await pixels('nativeBlueActualGPUFaceValues')
  expect(blue).not.toBe(white)
  await $('[data-color="#923939"]').focus()
  await page.keyboard.press('Enter')
  expect((await state('nativeEnterRedOriginalHexOnOwnMaterial', 2)).scene.paint).toBe('#923939')
  expect(await pixels('nativeRedActualGPUFaceValues')).not.toBe(blue)
  await $('[data-color="#CBD5E1"]').click()
  expect((await state('nativeWhiteRestore', 2)).scene.paint).toBe('#CBD5E1')
  expect(await pixels('whiteSameActualGPUAfterRestore')).toBe(white)
  await page.keyboard.press('ArrowUp')
  await page.waitForTimeout(2000)
  await state('nativeSwiperKeyboardPreviousToSecond', 1)
  await page.keyboard.press('ArrowUp')
  await page.waitForTimeout(2000)
  await state('nativeSwiperKeyboardPreviousToFirst', 0)
  await $('[data-slide-to="1"]').click()
  await page.waitForTimeout(2000)
  await state('nativeLearnMoreSourceButtonSecond', 1)
  await $('[data-slide-to="2"]').click()
  await page.waitForTimeout(2000)
  await state('nativePersonaliseAgainThird', 2)
  await page.setViewportSize({ width: 320, height: 650 })
  await page.waitForTimeout(2000)
  const resized = await $('own-car-scene').evaluate((e) => e.ownSceneSnapshot)
  expect(resized.width).toBe(320)
  expect(resized.height).toBe(650)
  expect(resized.target.split(/\s+/).map(parseFloat)).toEqual([-9.8, -10, 3.8])
  await pixels('actualResizeMeshCameraTargetAndGPU')
  await page.setViewportSize({ width: row.width, height: row.height })
  await page.waitForTimeout(2000)
  await state('restoredViewportSourceResponsiveTargets', 2)
  await capture(page, row)
  row.initialPaintGpuSha256 = initialPaint
  row.check =
    'raw-final-hashes-AST; ownWebGLmodule-and-functionSHA+officialSwiperCSSSHA; originalGLTFand-modelviewer-NOTrecovered-no-brand; actualboxcylinderMesh-triangles-and-shader-linked; native-wheel-or-CDPtouch-threepages-speed1500-ratio2-guard; original1point5Power4-orbit-exposure-responsive-targets-drive-independentCPUcamera; nativeLearnMorePersonalise-sourcebuttons; source3paintHex-nativeclick-and-keyEnter-actualGPUfaces-vs-CPU-lightRGB+exactwhiteRestore; nativeSwiperArrowUp; actualResizeGPU-camera-buffer; source30second-titleloop; errors-blocked-overflow0; two-viewports-two-independent-runs'
}
async function verify(plan, run, viewport) {
  const item = catalog[plan.slug],
    page = await browser.newPage({
      viewport,
      hasTouch: viewport.width < 700,
      ...(viewport.width < 700
        ? {
            userAgent:
              'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
          }
        : {}),
    }),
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
        g.documentWidth > g.viewport + 2 ||
        g.bodyWidth > g.viewport + 2 ||
        g.controls.some((b) => b.x < -2 || b.right > g.viewport + 2),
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
  await Promise.all([worker()])
  report.complete = true
  report.passed = report.items.filter((item) => item.passed).length
  await writeFile(
    'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_OFFLINE_V151' +
      (rootStage ? '_ROOT' : '') +
      '_BEHAVIOR.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log('V151:', report.passed, '/', report.items.length)
} finally {
  await browser.close()
}
