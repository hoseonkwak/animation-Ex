import { historicalRestrictedLibraryReason } from './reconstruction-library-audit-v1.mjs'
import { runtimeDocumentPath } from '../src/shared/internalPreviewDocument.ts'
import { isAllowedResponsiveFeatureRequest } from './responsive-feature-policy-v2.mjs'
/* global document, innerWidth, scrollY, getComputedStyle, camera, textMesh, scene, PIXI, pp, balloon, wave, cycle */
import process from 'node:process'
import console from 'node:console'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { setTimeout, clearTimeout } from 'node:timers'
import { assertReconstructionMetadata, assertDeployableFiles } from './deployable-assets.mjs'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { chromium } from '@playwright/test'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
if (process.argv.includes('--help')) {
  console.log(
    '로컬 stage의 정확한 아티팩트를 opaque sandbox·동일 origin GET/HEAD 정책으로 반복 검사합니다.\n환경: RESPONSIVE_V3_STAGE, RESPONSIVE_V3_ORIGIN, RESPONSIVE_V3_REPORT, RESPONSIVE_V3_SLUGS\n서버는 /verify 와 해당 stage /runtime/ 파일을 제공해야 합니다. 기본 서버: http://127.0.0.1:5176',
  )
  process.exit(0)
}
const appRoot = path.resolve(import.meta.dirname, '..'),
  workspaceRoot = path.resolve(appRoot, '../..'),
  origin = process.env.RESPONSIVE_V3_ORIGIN ?? 'http://127.0.0.1:5176',
  originUrl = new URL(origin)
if (
  originUrl.protocol !== 'http:' ||
  !['127.0.0.1', 'localhost'].includes(originUrl.hostname) ||
  originUrl.origin !== origin
)
  throw Error('LOCAL_EXACT_ORIGIN_REQUIRED')
const wrapperPath = process.env.RESPONSIVE_V3_WRAPPER_PATH ?? '/verify'
if (!['/verify', '/__verify__'].includes(wrapperPath)) throw Error('EXACT_WRAPPER_PATH_REQUIRED')
const evidenceRunId = new Date().toISOString().replace(/[^0-9]/g, ''),
  reportPath = path.resolve(
    process.env.RESPONSIVE_V3_REPORT ??
      path.join(workspaceRoot, 'docs/evidence', 'RESPONSIVE_FEATURE_' + evidenceRunId + '.json'),
  )
const hash = (b) => createHash('sha256').update(b).digest('hex'),
  stage = path.resolve(
    process.env.RESPONSIVE_V3_STAGE ?? path.join(appRoot, '.wrangler/responsive-v3'),
  ),
  catalog = JSON.parse(await readFile(stage + '/catalog.json', 'utf8')),
  b = await chromium.launch(),
  report = {
    checkedAt: new Date().toISOString(),
    complete: false,
    validator: 'responsive-features-v21-d082-native-word-hover-backdrop-exact-origin-get-head',
    validatorSha256: hash((await readFile(import.meta.filename, 'utf8')).replaceAll('\r\n', '\n')),
    stage: path.relative(workspaceRoot, stage).replaceAll('\\', '/'),
    origin,
    wrapperPath,
    allowedMethods: ['GET', 'HEAD'],
    policySha256: hash(
      (
        await readFile(new URL('./responsive-feature-policy-v2.mjs', import.meta.url), 'utf8')
      ).replaceAll('\r\n', '\n'),
    ),
    evidenceRunId,
    historicalLibraryAuditSha256: hash(
      (
        await readFile(new URL('./reconstruction-library-audit-v1.mjs', import.meta.url), 'utf8')
      ).replaceAll('\r\n', '\n'),
    ),
    originalComparison: 'not-verified',
    visual: 'not-applicable',
    items: [],
  }
let cursor = 0,
  saves = Promise.resolve()
const persist = () =>
  (saves = saves.then(() => writeFile(reportPath, JSON.stringify(report, null, 2) + '\n')))
const geometry = () => ({
  documentWidth: document.documentElement.scrollWidth,
  bodyWidth: document.body.scrollWidth,
  innerWidth,
  children: document.body.children.length,
  text: document.body.innerText.slice(0, 100),
  brokenImages: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
  fit: document.documentElement.dataset.motionRootCanvasV3 ?? null,
  bodyBounds: document.body.getBoundingClientRect().toJSON(),
  contentBounds: [...document.body.children]
    .filter((e) => !['SCRIPT', 'STYLE', 'LINK'].includes(e.tagName))
    .map((e) => ({
      tag: e.tagName,
      className: e.className,
      rect: e.getBoundingClientRect().toJSON(),
    })),
  activeStates: [
    ...document.querySelectorAll(
      '.active,.active-text,[aria-selected=true],.highlight,.processing',
    ),
  ].map((e) => ({
    tag: e.tagName,
    className: e.className,
    style: e.getAttribute('style'),
    text: e.textContent.slice(0, 80),
  })),
})
async function capture(slug, item, viewport, run) {
  const p = await b.newPage({ viewport }),
    errors = [],
    blocked = [],
    allowedRequests = [],
    view = { ...viewport, run, errors, blocked, allowedRequests }
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push('HTTP_' + r.status() + ': ' + r.url())
  })
  let timedOut = false
  const watchdog = setTimeout(() => {
    timedOut = true
    void p.close().catch(() => {})
  }, 45000)
  await p.route('**/*', (r) => {
    if (
      isAllowedResponsiveFeatureRequest({
        origin,
        wrapperPath,
        runtimePrefix: `/runtime/${slug}/${item.version}/`,
        url: r.request().url(),
        method: r.request().method(),
      })
    ) {
      allowedRequests.push({ method: r.request().method(), url: r.request().url() })
      return r.continue()
    }
    blocked.push(r.request().url())
    return r.abort()
  })
  try {
    const documentPath = runtimeDocumentPath(slug, item.version, item.entryDocument)
    const url = origin + documentPath
    await p.goto(origin + wrapperPath)
    await p.locator('iframe').evaluate((e, u) => (e.src = u), url)
    const frame = await (await p.locator('iframe').elementHandle()).contentFrame()
    await frame.waitForURL(
      (actual) => actual.origin === origin && actual.pathname === documentPath,
      { waitUntil: 'load', timeout: 25000 },
    )
    const scope = p.frameLocator('iframe'),
      body = scope.locator('body')
    await p.waitForTimeout(item.reconstruction.probe?.initialWaitMs ?? 2500)
    view.before = await body.evaluate(geometry)
    const first = await p.locator('iframe').screenshot()
    await p.waitForTimeout(650)
    const second = await p.locator('iframe').screenshot()
    if (item.reconstruction.probe?.action === 'audio-playback') {
      await scope.locator(item.reconstruction.probe.selector).click()
      await p.waitForTimeout(700)
      view.sourceAudio = await body.evaluate(() =>
        [...document.querySelectorAll('audio')].map((a) => ({
          paused: a.paused,
          currentTime: a.currentTime,
          volume: a.volume,
          duration: a.duration,
          src: a.currentSrc,
          readyState: a.readyState,
        })),
      )
      if (
        !view.sourceAudio.some(
          (a) => a.currentTime > 0 && a.volume > 0 && Number.isFinite(a.duration),
        )
      )
        throw Error('AUTHORED_AUDIO_PLAYBACK_NOT_OBSERVED')
      view.interaction =
        'native original audio control; decoded playback time and nonzero volume observed'
    } else if (item.reconstruction.probe?.action === 'password-state') {
      await scope.locator(item.reconstruction.probe.selector).fill('password')
      await scope.locator('.ui-submit').click()
      await p.waitForTimeout(2200)
      view.sourcePasswordState = await scope.locator('#app').getAttribute('data-state')
      if (view.sourcePasswordState !== 'success')
        throw Error('PASSWORD_STATE_NOT_SUCCESS ' + view.sourcePasswordState)
      view.interaction =
        'native password input and submit button; original XState validating to success observed'
    } else if (item.reconstruction.probe?.action === 'mail-attachment') {
      const svg =
          '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect width="240" height="160" fill="#b9d9ef"/><circle cx="180" cy="40" r="23" fill="#ffd27d"/><path d="m0 160 80-100 70 70 30-30 60 60" fill="#518779"/></svg>',
        buffer = Buffer.from(svg)
      await scope
        .locator(item.reconstruction.probe.selector)
        .setInputFiles({ name: 'motion-lab-cc0-sample.svg', mimeType: 'image/svg+xml', buffer })
      await scope.locator('.mail-attachment-image').evaluate((e) => e.decode())
      view.sourceUpload = {
        name: 'motion-lab-cc0-sample.svg',
        sha256: hash(buffer),
        filled: await scope
          .locator('.mail-attachment-container')
          .evaluate((e) => e.classList.contains('filled')),
      }
      if (!view.sourceUpload.filled) throw Error('SOURCE_ATTACHMENT_NOT_FILLED')
      view.interaction =
        'real FileReader upload of authored CC0 sample; original attachment preview and paperclips observed'
    } else if (item.reconstruction.probe?.action === 'pointer-path') {
      const box = await scope.locator(item.reconstruction.probe.selector).first().boundingBox()
      await p.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.1)
      await p.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.8, { steps: 12 })
      view.interaction = 'native mouse path across source parallax artwork'
      view.sourceTransform = await scope
        .locator(item.reconstruction.probe.selector)
        .first()
        .evaluate((e) => e.style.transform)
    } else if (item.reconstruction.probe?.action === 'native-hover-backdrop') {
      const read = (body) => ({
        classes: body.className,
        afterBackground: body.ownerDocument.defaultView.getComputedStyle(body, ':after')
          .backgroundImage,
        beforeBackground: body.ownerDocument.defaultView.getComputedStyle(body, ':before')
          .backgroundImage,
      })
      view.sourceHoverBackdropBefore = await scope.locator('body').evaluate(read)
      await scope.locator(item.reconstruction.probe.selector).hover()
      await p.waitForTimeout(1100)
      view.sourceHoverBackdropAfter = await scope.locator('body').evaluate(read)
      if (
        view.sourceHoverBackdropBefore.classes.includes('img-2-wrap') ||
        !view.sourceHoverBackdropAfter.classes.includes('img-2-wrap')
      )
        throw Error('SOURCE_WORD_HOVER_BODY_STATE_NOT_CHANGED')
      view.interaction =
        'Original text hover selects original body img-2-wrap state and animates the authored sample background layer'
    } else if (item.reconstruction.probe?.action === 'native-parallax-scroll') {
      const read = (body) => ({
        scrollY: body.ownerDocument.defaultView.scrollY,
        title: body.querySelector('header h1').getBoundingClientRect().top,
        main: body.querySelector('main').getBoundingClientRect().top,
        foreground: body.querySelector('header img').getBoundingClientRect().top,
      })
      view.sourceParallaxBefore = await scope.locator('body').evaluate(read)
      await p.mouse.move(view.width / 2, view.height / 2)
      await p.mouse.wheel(0, 950)
      await p.waitForTimeout(450)
      view.sourceParallaxAfter = await scope.locator('body').evaluate(read)
      if (
        view.sourceParallaxAfter.scrollY < view.sourceParallaxBefore.scrollY + 100 ||
        Math.abs(view.sourceParallaxAfter.title - view.sourceParallaxBefore.title) > 1 ||
        view.sourceParallaxAfter.main >= view.sourceParallaxBefore.main - 100 ||
        view.sourceParallaxAfter.foreground >= view.sourceParallaxBefore.foreground - 100
      )
        throw Error('SOURCE_FIXED_TITLE_SCROLL_LAYERS_NOT_CHANGED')
      view.interaction =
        'Native iframe scroll keeps original fixed heading while original foreground mountain and article move to occlude it'
    } else if (item.reconstruction.probe?.action === 'native-wave-reload') {
      const button = scope.locator('#reload')
      await button.waitFor({ state: 'visible' })
      await p.waitForFunction(
        () => {
          const f = document.querySelector('iframe')
          return !!f
        },
        { timeout: 1000 },
      )
      await button.evaluate(
        (e) =>
          new Promise((resolve, reject) => {
            let n = 0
            const t = e.ownerDocument.defaultView.setInterval(() => {
              if (e.classList.contains('active')) {
                e.ownerDocument.defaultView.clearInterval(t)
                resolve(true)
              } else if (++n > 150) {
                e.ownerDocument.defaultView.clearInterval(t)
                reject(Error('SOURCE_WAVE_COMPLETION_TIMEOUT'))
              }
            }, 100)
          }),
      )
      const read = (e) => ({
        active: e.classList.contains('active'),
        canvas: e.ownerDocument.querySelector('canvas').toDataURL(),
      })
      view.sourceWaveBefore = await button.evaluate(read)
      await button.click()
      await p.waitForTimeout(550)
      view.sourceWaveAfter = await button.evaluate(read)
      if (
        !view.sourceWaveBefore.active ||
        view.sourceWaveAfter.active ||
        view.sourceWaveBefore.canvas === view.sourceWaveAfter.canvas
      )
        throw Error('SOURCE_CANVAS_RELOAD_NOT_CHANGED')
      view.interaction =
        'Original finite canvas wave reaches completion then native reload resets progress and draws a new moving wave'
    } else if (item.reconstruction.probe?.action === 'vue-image-slide') {
      const read = (body) => ({
        active: [...body.querySelectorAll('.slide-wrapper')].findIndex((e) =>
          e.classList.contains('active'),
        ),
        headline: body.querySelector('.slide-wrapper.active')?.textContent.trim(),
      })
      view.sourceVueBefore = await scope.locator('body').evaluate(read)
      await scope
        .locator(
          view.width < 630 ? '.pagination-item:nth-child(2)' : item.reconstruction.probe.selector,
        )
        .click()
      await p.waitForTimeout(1900)
      view.sourceVueAfter = await scope.locator('body').evaluate(read)
      if (
        view.sourceVueBefore.active !== 0 ||
        view.sourceVueAfter.active !== 1 ||
        view.sourceVueBefore.headline === view.sourceVueAfter.headline
      )
        throw Error('SOURCE_VUE_ACTIVE_SLIDE_NOT_CHANGED')
      view.interaction =
        'Original Vue slider button changes reactive active slide 0 to 1 and displayed headline'
    } else if (item.reconstruction.probe?.action === 'vue-book-flip') {
      const book = scope.locator(item.reconstruction.probe.selector)
      const read = (e) => ({
        classes: e.className,
        transform: e.ownerDocument.defaultView.getComputedStyle(e).transform,
        coverTransform: e.ownerDocument.defaultView.getComputedStyle(
          e.querySelector('.v-book-cover') ?? e,
        ).transform,
      })
      view.sourceVueBefore = await book.evaluate(read)
      await book.click()
      await p.waitForTimeout(1400)
      view.sourceVueAfter = await book.evaluate(read)
      if (
        view.sourceVueBefore.classes === view.sourceVueAfter.classes ||
        !view.sourceVueAfter.classes.includes('flipped')
      )
        throw Error('SOURCE_VUE_BOOK_FLIP_NOT_CHANGED')
      view.interaction =
        'Original Vue book click toggles reactive isFlipped class and CSS 3D book presentation'
    } else if (item.reconstruction.probe?.action === 'hero-scroll') {
      const image = scope.locator(item.reconstruction.probe.selector),
        readImage = (e) => ({
          scrollY: e.ownerDocument.defaultView.scrollY,
          transform: e.ownerDocument.defaultView.getComputedStyle(e).transform,
        })
      view.sourceHeroBefore = await image.evaluate(readImage)
      await p.mouse.move(view.width / 2, view.height / 2)
      await p.mouse.wheel(0, 750)
      await p.waitForTimeout(500)
      view.sourceHeroAfter = await image.evaluate(readImage)
      if (
        view.sourceHeroAfter.scrollY <= view.sourceHeroBefore.scrollY + 10 ||
        view.sourceHeroAfter.transform === view.sourceHeroBefore.transform
      )
        throw Error('SOURCE_HERO_SCROLL_TRANSFORM_NOT_CHANGED')
      view.interaction =
        'native iframe wheel scroll changes original hero image translate/scale above original article'
    } else if (item.reconstruction.probe?.action === 'blend-demo') {
      const readBlend = (body) => ({
        demo: body.dataset.demo,
        layers: [...body.querySelectorAll('#container>div')].map((e) => ({
          background: e.style.backgroundImage,
          blend: e.ownerDocument.defaultView.getComputedStyle(e).mixBlendMode,
        })),
      })
      view.sourceBlendBefore = await scope.locator('body').evaluate(readBlend)
      await scope.locator(item.reconstruction.probe.selector).click()
      await p.waitForTimeout(1400)
      view.sourceBlendAfter = await scope.locator('body').evaluate(readBlend)
      if (
        view.sourceBlendAfter.demo !== '2' ||
        view.sourceBlendBefore.demo === '2' ||
        JSON.stringify(view.sourceBlendBefore.layers) ===
          JSON.stringify(view.sourceBlendAfter.layers)
      )
        throw Error('SOURCE_BLEND_LAYERS_NOT_CHANGED')
      view.interaction =
        'original demo link changes body data-demo and all layered background/blend-mode recipes'
    } else if (item.reconstruction.probe?.action === 'fluid-gui') {
      const gui = scope.locator('.lil-gui.root').first(),
        title = gui.locator(':scope > .title')
      view.sourceFluidGui = {
        closedBefore: await gui.evaluate((e) => e.classList.contains('closed')),
      }
      await title.click()
      const radius = scope
        .locator('.lil-gui .controller')
        .filter({ hasText: 'Radius' })
        .first()
        .locator('input')
        .first()
      view.sourceFluidGui.radiusBefore = await radius.inputValue()
      await radius.fill('0.07')
      await radius.press('Enter')
      view.sourceFluidGui.radiusAfter = await radius.inputValue()
      await title.click()
      await p.waitForTimeout(500)
      view.sourceFluidGui.closedAfter = await gui.evaluate((e) => e.classList.contains('closed'))
      if (
        !view.sourceFluidGui.closedBefore ||
        !view.sourceFluidGui.closedAfter ||
        Math.abs(parseFloat(view.sourceFluidGui.radiusAfter) - 0.07) > 0.0001
      )
        throw Error('SOURCE_FLUID_GUI_CONTROL_DID_NOT_APPLY')
      const box = await scope.locator(item.reconstruction.probe.selector).first().boundingBox()
      await p.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.15)
      await p.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.7, { steps: 20 })
      await p.waitForTimeout(300)
      view.interaction =
        'original lil-gui radius input edited then panel closed to original state; native canvas cursor brush distorts loaded local texture'
    } else if (item.reconstruction.probe?.action === 'body-theme-toggle') {
      const readTheme = (body) => {
        const w = body.ownerDocument.defaultView
        return {
          dark: body.classList.contains('dark'),
          paints: ['body', 'html', '.cell .inner', '.squig'].map((selector) => {
            const e = body.ownerDocument.querySelector(selector),
              s = w.getComputedStyle(e)
            return {
              selector,
              background: s.backgroundColor,
              color: s.color,
              fill: s.fill,
              stroke: s.stroke,
            }
          }),
        }
      }
      view.sourceThemeBefore = await scope.locator('body').evaluate(readTheme)
      const box = await scope.locator(item.reconstruction.probe.selector).boundingBox()
      await p.mouse.click(box.x + box.width / 2, box.y + Math.min(180, box.height / 2))
      await p.waitForTimeout(450)
      view.sourceThemeAfter = await scope.locator('body').evaluate(readTheme)
      if (
        view.sourceThemeBefore.dark === view.sourceThemeAfter.dark ||
        JSON.stringify(view.sourceThemeBefore.paints) ===
          JSON.stringify(view.sourceThemeAfter.paints)
      )
        throw Error('SOURCE_DARK_PAINT_DID_NOT_TOGGLE')
      view.interaction =
        'original document click toggles dark class and computed artwork paint colors'
    } else if (item.reconstruction.probe?.action === 'anaglyph-hover') {
      const target = scope.locator(item.reconstruction.probe.selector),
        read = (e) => ({
          fontSize: getComputedStyle(e).fontSize,
          textShadow: getComputedStyle(e).textShadow,
          text: e.textContent,
        })
      view.sourceAnaglyphBefore = await target.evaluate(read)
      await target.hover()
      await p.waitForTimeout(500)
      view.sourceAnaglyphAfter = await target.evaluate(read)
      if (
        parseFloat(view.sourceAnaglyphAfter.fontSize) <=
          parseFloat(view.sourceAnaglyphBefore.fontSize) ||
        view.sourceAnaglyphAfter.textShadow === 'none'
      )
        throw Error('SOURCE_ANAGLYPH_HOVER_NOT_OBSERVED')
      view.interaction =
        'original character hover enlarges type while keeping original red/cyan shadow'
    } else if (
      ['pixi-packed-state', 'pixi-sprite-state'].includes(item.reconstruction.probe?.action)
    ) {
      const packed = item.reconstruction.probe.action === 'pixi-packed-state'
      const readPacked = () => ({
        version: PIXI.VERSION,
        rendererType: pp.app.renderer.type,
        particles: pp.particles.length,
        shapes: pp.shapes.length,
        timelineTime: pp.timeline.time(),
        bloom: pp.container.filters[0] instanceof PIXI.filters.AdvancedBloomFilter,
        first: { x: pp.particles[0]?.x, y: pp.particles[0]?.y, angle: pp.particles[0]?.angle },
      })
      const readSprites = (body, name) => {
        if (!body.ownerDocument) throw Error('SOURCE_DOCUMENT_CONTEXT_MISSING')
        const effect = name === 'wave' ? wave : name === 'cycle' ? cycle : balloon
        return {
          instance: name,
          version: PIXI.VERSION,
          rendererType: effect.app.renderer.type,
          particles: effect.particles.length,
          progress: effect.progress,
          first: {
            x: effect.particles[0]?.bunny.x,
            y: effect.particles[0]?.bunny.y,
            progress: effect.particles[0]?.progress,
          },
        }
      }
      view.sourcePixiBefore = await scope
        .locator('body')
        .evaluate(
          packed ? readPacked : readSprites,
          item.reconstruction.probe.instanceName ?? 'balloon',
        )
      await p.waitForTimeout(450)
      view.sourcePixiAfter = await scope
        .locator('body')
        .evaluate(
          packed ? readPacked : readSprites,
          item.reconstruction.probe.instanceName ?? 'balloon',
        )
      const a = view.sourcePixiBefore,
        b = view.sourcePixiAfter
      if (b.version !== '5.1.6' || b.rendererType !== 1 || b.particles < 1)
        throw Error('OFFICIAL_PIXI_SOURCE_STATE_MISSING')
      if (packed) {
        if (
          b.shapes !== 5 ||
          b.particles !== 500 ||
          !b.bloom ||
          Math.abs(b.timelineTime - a.timelineTime) < 0.1
        )
          throw Error('SOURCE_PACKED_PARTICLE_TIMELINE_NOT_MOVING')
      } else if (
        Math.abs(b.first.x - a.first.x) + Math.abs(b.first.y - a.first.y) < 0.1 &&
        Math.abs(b.first.progress - a.first.progress) < 0.1
      )
        throw Error('SOURCE_SPRITES_NOT_MOVING')
      view.interaction =
        'timed-only: original Pixi ' +
        (packed
          ? '500-particle packing, five letter templates, bloom and timeline'
          : 'sprite creation and motion') +
        ' observed without user input'
    } else if (item.reconstruction.probe?.action === 'three-typeface') {
      const readThree = () => ({
        vertices: textMesh.geometry.vertices?.length ?? 0,
        faces: textMesh.geometry.faces?.length ?? 0,
        meshInScene: scene.children.includes(textMesh),
        camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      })
      view.sourceThreeBefore = await scope.locator('body').evaluate(readThree)
      const box = await scope.locator(item.reconstruction.probe.selector).boundingBox()
      await p.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.2)
      await p.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.7, { steps: 14 })
      await p.waitForTimeout(400)
      view.sourceThreeAfter = await scope.locator('body').evaluate(readThree)
      if (
        !view.sourceThreeAfter.meshInScene ||
        view.sourceThreeAfter.vertices < 100 ||
        view.sourceThreeAfter.faces < 100
      )
        throw Error('SOURCE_TEXT_GEOMETRY_NOT_CREATED')
      if (
        Math.abs(view.sourceThreeBefore.camera.x - view.sourceThreeAfter.camera.x) +
          Math.abs(view.sourceThreeBefore.camera.y - view.sourceThreeAfter.camera.y) <
        1
      )
        throw Error('SOURCE_THREE_CAMERA_DID_NOT_MOVE')
      view.interaction =
        'original floating text mesh has real vertices/faces in scene; native canvas pointer changes source camera'
    } else if (item.reconstruction.probe?.action === 'source-effect-state') {
      const target = scope.locator(item.reconstruction.probe.selector).first(),
        state = scope.locator(item.reconstruction.probe.stateSelector).first()
      const readState = (e) => {
        const w = e.ownerDocument.defaultView
        return {
          color: w.getComputedStyle(e).color,
          transform: w.getComputedStyle(e).transform,
          opacity: w.getComputedStyle(e).opacity,
          pseudoOpacity: w.getComputedStyle(e, '::before').opacity,
          timelinePaused: w.tl?.paused(),
          timelineTime: w.tl?.time(),
        }
      }
      view.sourceEffectBefore = await state.evaluate(readState)
      const box = await target.boundingBox()
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      if (item.reconstruction.probe.click)
        await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await p.waitForTimeout(item.reconstruction.probe.settleMs ?? 500)
      view.sourceEffectAfter = await state.evaluate(readState)
      if (item.reconstruction.probe.click) {
        if (
          view.sourceEffectBefore.timelinePaused !== true ||
          view.sourceEffectAfter.timelinePaused !== false
        )
          throw Error('SOURCE_PAUSED_TIMELINE_DID_NOT_PLAY')
      } else if (
        view.sourceEffectBefore.color === view.sourceEffectAfter.color &&
        view.sourceEffectBefore.pseudoOpacity === view.sourceEffectAfter.pseudoOpacity
      )
        throw Error('SOURCE_HOVER_STYLE_DID_NOT_CHANGE')
      view.interaction =
        'native original ' +
        (item.reconstruction.probe.click
          ? 'paused timeline click-to-exit'
          : 'split-character hover') +
        ' with computed source state asserted'
    } else if (item.reconstruction.probe?.action === 'native-css-gallery') {
      const element = scope.locator(item.reconstruction.probe.selector).first(),
        kind = item.reconstruction.probe.kind
      const readState = (e) => ({
        expanded: e.querySelectorAll('.full').length,
        transform: getComputedStyle(e.querySelector('img') ?? e).transform,
        fontSize: e.querySelector('text')
          ? getComputedStyle(e.querySelector('text')).fontSize
          : null,
      })
      view.sourceCssBefore = await element.evaluate(readState)
      const box = await element.boundingBox()
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      if (kind === 'sidle') await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await p.waitForTimeout(item.reconstruction.probe.settleMs ?? 1200)
      view.sourceCssAfter = await element.evaluate(readState)
      if (kind === 'sidle' && view.sourceCssAfter.expanded !== 1)
        throw Error('SOURCE_IMAGE_NOT_EXPANDED')
      if (
        kind === 'mask' &&
        parseFloat(view.sourceCssAfter.fontSize) <= parseFloat(view.sourceCssBefore.fontSize)
      )
        throw Error('SOURCE_MASK_TEXT_NOT_EXPANDED')
      if (kind === 'panorama' && view.sourceCssBefore.transform === view.sourceCssAfter.transform)
        throw Error('SOURCE_PANORAMA_DID_NOT_PAN')
      view.interaction =
        'native ' + kind + ' artwork input with original CSS/WAAPI state change asserted'
    } else if (item.reconstruction.probe?.action === 'gallery-next') {
      const current = scope.locator('.current-active'),
        readSlide = (e) => ({
          number: e.querySelector('.number__slide').textContent,
          title: e.querySelector('.title__slide').textContent,
          background: e.querySelector('.img__slide').style.backgroundImage,
        })
      view.sourceSlideBefore = await current.evaluate(readSlide)
      const box = await scope.locator(item.reconstruction.probe.selector).first().boundingBox()
      await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await p.waitForTimeout(2500)
      view.sourceSlideAfter = await current.evaluate(readSlide)
      if (
        !view.sourceSlideBefore.background ||
        !view.sourceSlideAfter.background ||
        view.sourceSlideBefore.background === view.sourceSlideAfter.background ||
        view.sourceSlideBefore.number === view.sourceSlideAfter.number
      )
        throw Error('SOURCE_GALLERY_DID_NOT_ADVANCE')
      view.interaction =
        'real next-slide click changes original center background, ordinal and title through source clip timeline'
    } else if (item.reconstruction.probe?.action === 'point-click') {
      const box = await scope.locator(item.reconstruction.probe.selector).first().boundingBox()
      await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      view.interaction = 'native click at actual source artwork coordinates'
    } else if (item.reconstruction.probe?.action === 'emoji-search') {
      const input = scope.locator(item.reconstruction.probe.selector)
      await input.fill('coffee')
      await p.waitForTimeout(450)
      const button = scope.locator('.result .button').first()
      const label = await button.textContent()
      if (label !== '☕') throw Error('LOCAL_EMOJI_SEARCH_RESULT_MISMATCH')
      await button.click()
      const value = await input.inputValue()
      if (!value.includes('coffee') || !value.includes('☕'))
        throw Error('SOURCE_EMOJI_INSERTION_FAILED')
      view.sourceEmoji = { query: 'coffee', button: label, value }
      view.interaction = 'real local keyword search and original result-button insertion'
    } else if (item.reconstruction.probe?.action === 'vertical-drag') {
      view.sourceSwiperBefore = await scope
        .locator(item.reconstruction.probe.selector)
        .evaluate((e) => ({ activeIndex: e.swiper?.activeIndex, translate: e.swiper?.translate }))
      const box = await scope.locator(item.reconstruction.probe.selector).first().boundingBox()
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await p.mouse.down()
      await p.mouse.move(
        box.x + box.width / 2,
        box.y + box.height / 2 + (item.reconstruction.probe.distance ?? 160),
        { steps: 15 },
      )
      await p.mouse.up()
      await p.waitForTimeout(700)
      view.sourceSwiperAfter = await scope
        .locator(item.reconstruction.probe.selector)
        .evaluate((e) => ({ activeIndex: e.swiper?.activeIndex, translate: e.swiper?.translate }))
      if (view.sourceSwiperBefore.activeIndex === view.sourceSwiperAfter.activeIndex)
        throw Error('SOURCE_VERTICAL_SLIDE_UNCHANGED')
      view.interaction = 'native vertical drag changes actual Swiper active slide'
    } else if (item.reconstruction.probe?.action === 'card-disintegration') {
      view.sourceCardBefore = await body.evaluate((e) => {
        const w = e.ownerDocument.defaultView,
          card = e.querySelector('.card'),
          obj = w.disintegrate.getDisObj(card)
        w.__motionCardProof = { card, obj }
        const pixels = obj.scrnCtx.getImageData(
          0,
          0,
          obj.scrnCanvas.width,
          obj.scrnCanvas.height,
        ).data
        let nonTransparent = 0
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) nonTransparent++
        return {
          rasterWidth: obj.scrnCanvas.width,
          rasterHeight: obj.scrnCanvas.height,
          rasterNonTransparent: nonTransparent,
          basis: obj.scrnCanvas.dataset.motionRasterBasis,
        }
      })
      await scope.locator(item.reconstruction.probe.selector).click()
      await p.waitForTimeout(160)
      view.sourceCardAfter = await body.evaluate((e) => {
        const w = e.ownerDocument.defaultView,
          { card, obj } = w.__motionCardProof
        let nonTransparent = 0
        const pixels = obj.ctx.getImageData(0, 0, obj.canvas.width, obj.canvas.height).data
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) nonTransparent++
        return {
          particleCount: obj.particleArr.reduce((n, g) => n + g.myParticles.length, 0),
          overlayNonTransparent: nonTransparent,
          cardVisibility: w.getComputedStyle(card.parentNode).visibility,
        }
      })
      if (
        view.sourceCardBefore.rasterNonTransparent < 32 ||
        view.sourceCardAfter.particleCount < 1 ||
        view.sourceCardAfter.overlayNonTransparent < 32
      )
        throw Error('SOURCE_CARD_PARTICLES_NOT_RENDERED')
      view.interaction =
        'original delete handler creates visible original disintegration particles from authored card primitive drawing'
    } else if (item.reconstruction.probe?.action === 'gsap-rotation-drag') {
      const readRotation = (e) => {
        const w = e.ownerDocument.defaultView
        return {
          x: w.gsap.getProperty('#dragger', 'x'),
          rotationY: w.gsap.getProperty('.box', 'rotationY'),
          panels: e.querySelectorAll('.box').length,
        }
      }
      view.sourceRotationBefore = await body.evaluate(readRotation)
      const box = await scope.locator(item.reconstruction.probe.selector).boundingBox()
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await p.mouse.down()
      await p.mouse.move(
        box.x + box.width / 2 + (item.reconstruction.probe.distance ?? 130),
        box.y + box.height / 2,
        { steps: 15 },
      )
      await p.mouse.up()
      await p.waitForTimeout(700)
      view.sourceRotationAfter = await body.evaluate(readRotation)
      if (
        view.sourceRotationBefore.panels !== 30 ||
        view.sourceRotationAfter.panels !== 30 ||
        Math.abs(view.sourceRotationBefore.rotationY - view.sourceRotationAfter.rotationY) < 0.1
      )
        throw Error('SOURCE_GSAP_ROTATION_UNCHANGED')
      view.interaction =
        'native Draggable gesture changes actual GSAP rotationY of the preserved 30-panel carousel'
    } else if (item.reconstruction.probe?.action === 'gsap-vertical-drag') {
      const selector = item.reconstruction.probe.selector
      const getY = (e) => e.ownerDocument.defaultView.gsap.getProperty(e, 'y')
      const target = scope.locator(selector).first()
      view.sourceDragYBefore = await target.evaluate(getY)
      const box = await target.boundingBox()
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await p.mouse.down()
      await p.mouse.move(
        box.x + box.width / 2,
        box.y + box.height / 2 + (item.reconstruction.probe.distance ?? -70),
        { steps: 15 },
      )
      await p.mouse.up()
      await p.waitForTimeout(500)
      view.sourceDragYAfter = await target.evaluate(getY)
      if (Math.abs(view.sourceDragYAfter - view.sourceDragYBefore) < 0.1)
        throw Error('SOURCE_GSAP_VERTICAL_DRAG_UNCHANGED')
      view.interaction = 'native vertical drag updates the actual source GSAP draggable y value'
    } else if (item.reconstruction.probe?.action === 'rotation-drag') {
      const target = scope.locator(item.reconstruction.probe.selector).first()
      const getRotation = (e) => e.ownerDocument.defaultView.gsap.getProperty(e, 'rotation')
      view.sourceRotationBefore = await target.evaluate(getRotation)
      const box = await target.boundingBox(),
        cx = box.x + box.width / 2,
        cy = box.y + box.height / 2,
        r = Math.max(4, Math.min(box.width, box.height) * 0.4)
      await p.mouse.move(cx, cy - r)
      await p.mouse.down()
      for (let i = 1; i <= 16; i++) {
        const angle = -Math.PI / 2 + ((i / 16) * Math.PI) / 2
        await p.mouse.move(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
      }
      await p.mouse.up()
      await p.waitForTimeout(500)
      view.sourceRotationAfter = await target.evaluate(getRotation)
      if (Math.abs(view.sourceRotationAfter - view.sourceRotationBefore) < 0.1)
        throw Error('SOURCE_ROTATION_DRAG_UNCHANGED')
      view.interaction =
        'native rotary drag changes actual Draggable rotation and source stroke indicator'
    } else if (item.reconstruction.probe?.action === 'horizontal-drag') {
      const box = await scope.locator(item.reconstruction.probe.selector).first().boundingBox()
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await p.mouse.down()
      await p.mouse.move(
        box.x + box.width / 2 + (item.reconstruction.probe.distance ?? 90),
        box.y + box.height / 2,
        { steps: 15 },
      )
      await p.mouse.up()
      view.interaction = 'native horizontal drag of source image-comparison thumb'
    } else if (item.reconstruction.probe?.action === 'native-scroll') {
      await p.mouse.move(250, 300)
      await p.mouse.wheel(0, item.reconstruction.probe.distance ?? 650)
      await p.waitForTimeout(item.reconstruction.probe.scrollObservationDelayMs ?? 250)
      view.sourceScrollTop = await body.evaluate(() => scrollY)
      view.interaction = 'native browser wheel in source document'
    } else if (item.reconstruction.probe?.action === 'point-hover') {
      const box = await scope.locator(item.reconstruction.probe.selector).first().boundingBox()
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      if (item.reconstruction.probe.selector.includes('.tree')) {
        view.sourceLights = await scope.locator('.bauble.light').count()
        if (!view.sourceLights) throw Error('SOURCE_LIGHTS_NOT_TRIGGERED')
      }
      view.interaction = 'native pointer moved over actual source artwork'
    } else if (item.reconstruction.probe?.action === 'type-keyup') {
      const input = scope.locator(item.reconstruction.probe.selector)
      await input.pressSequentially('Motion Lab')
      view.interaction = 'native typing with real keyup'
      view.sourceText = await scope
        .locator(item.reconstruction.probe.sourceTextSelector ?? 'h1 span.text')
        .textContent()
      if (view.sourceText !== 'Motion Lab') throw Error('SOURCE_TEXT_UNCHANGED')
    } else if (item.reconstruction.probe?.action === 'contextmenu') {
      await body.click({ button: 'right', position: { x: 100, y: 100 } })
      view.interaction = 'native right-click source contextmenu'
      view.contextVisible = await scope
        .locator('.context:not(.sub):not(.context--sub)')
        .evaluate((e) => e.classList.contains('is-visible'))
      if (!view.contextVisible) throw Error('CONTEXT_MENU_NOT_VISIBLE')
    } else if (item.reconstruction.probe?.action === 'pull-menu') {
      const box = await scope.locator(item.reconstruction.probe.selector).boundingBox()
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await p.mouse.down()
      await p.mouse.move(
        box.x + box.width / 2,
        box.y + box.height / 2 + (item.reconstruction.probe.distance ?? 90),
        { steps: 15 },
      )
      await p.mouse.up()
      view.interaction = 'native mouse drag of source pull-menu header'
    } else if (item.reconstruction.probe?.action === 'type-and-submit') {
      const input = scope.locator(item.reconstruction.probe.selector)
      await input.fill('Motion Lab')
      await input.press('Enter')
      view.processingObserved = await scope
        .locator('.finder')
        .evaluate((e) => e.classList.contains('processing'))
      view.interaction = 'native search focus, real typing and source form submit'
    } else if (item.reconstruction.probe?.action === 'edit-and-bold') {
      const editor = scope.locator('.rich_text')
      await editor.fill('Motion Lab')
      await editor.press('ControlOrMeta+A')
      await scope.locator('.boldify').click()
      view.editorHtml = await editor.innerHTML()
      view.editorBold = /<(?:b|strong)>/.test(view.editorHtml)
      view.interaction =
        'source WYSIWYG typing, preserved selection, real document.execCommand bold'
    } else if (item.reconstruction.practice) {
      const practice = item.reconstruction.practice
      if (practice.kind === 'typography-text') {
        await scope.locator(practice.selector).first().fill('Motion Lab', { timeout: 3000 })
        view.interaction = 'authored related static typography editing'
        view.practiceText = await scope.locator(practice.selector).first().textContent()
      } else {
        const slider = scope.locator('[data-motion-practice-controls] input[type=range]')
        await slider.press('End')
        view.practiceValue = await slider.inputValue()
        view.interaction = 'authored related ' + practice.kind + ' with native range End'
      }
    } else {
      let target = item.reconstruction.probe?.selector
      if (!target) {
        const selectors = await body.evaluate(() =>
          [...document.querySelectorAll('style')].flatMap((e) =>
            [...e.textContent.matchAll(/([^{}]+):hover[^{}]*\{/g)].map((m) =>
              m[1]
                .split(',')
                .pop()
                .trim()
                .replace(/::(?:before|after).*$/, ''),
            ),
          ),
        )
        for (const s of selectors) {
          try {
            if (await scope.locator(s).first().isVisible()) {
              target = s
              break
            }
          } catch {
            /* Non-queryable original CSS selectors are excluded from automatic hover discovery. */
          }
        }
      }
      view.interaction = 'real-clock-source-animation'
      if (target) {
        const t = scope.locator(target).first()
        if (await t.isVisible()) {
          await t.hover({ timeout: 2500 })
          view.interaction = 'hover ' + target
          if (item.reconstruction.probe?.action === 'click') {
            await t.click({ timeout: 2500 })
            view.interaction = 'click ' + target
          }
        }
      } else {
        const input = scope
          .locator(
            'input[type="checkbox"],input[type="radio"]:not(:checked),input[type="text"],input[type="search"],input:not([type]),textarea,[contenteditable]:not([contenteditable="false"])',
          )
          .first()
        if (await input.count()) {
          const type = await input.getAttribute('type')
          if (['checkbox', 'radio'].includes(type)) {
            if (await input.isVisible()) {
              await input.check({ timeout: 2500 })
              view.interaction = 'native ' + type + ' checked'
            } else {
              const id = await input.getAttribute('id')
              if (id) {
                const label = scope.locator('label[for="' + id + '"]')
                if (await label.first().isVisible()) {
                  await label.first().click({ timeout: 2500 })
                  view.interaction = 'native source label ' + id
                }
              }
            }
          } else if (await input.isVisible()) {
            await input.fill('Motion Lab', { timeout: 2500 })
            view.interaction = 'text input'
          }
        }
      }
      if (view.interaction === 'real-clock-source-animation') {
        await p.mouse.move(viewport.width / 2, viewport.height / 2)
        view.interaction = 'native pointer moved onto source artwork'
      }
    }
    await p.waitForTimeout(item.reconstruction.probe?.settleMs ?? 1100)
    const inputCapture = await p.locator('iframe').screenshot()
    view.after = await body.evaluate(geometry)
    view.sandbox = await p.locator('iframe').getAttribute('sandbox')
    const a = PNG.sync.read(first),
      c = PNG.sync.read(second),
      d = PNG.sync.read(inputCapture)
    const diff = (x, y) =>
      pixelmatch(x.data, y.data, null, x.width, x.height, {
        threshold: item.reconstruction.probe?.pixelThreshold ?? 0.15,
      }) /
      (x.width * x.height)
    view.pixelThreshold = item.reconstruction.probe?.pixelThreshold ?? 0.15
    view.activity = { timed: diff(a, c), input: diff(c, d) }
    let foreground = 0
    for (let i = 0; i < d.data.length && foreground < 32; i += 4)
      if (
        Math.abs(d.data[i] - d.data[0]) +
          Math.abs(d.data[i + 1] - d.data[1]) +
          Math.abs(d.data[i + 2] - d.data[2]) >
        24
      )
        foreground++
    view.foregroundPixelsAtLeast = foreground
    let initialForeground = 0
    for (let i = 0; i < a.data.length && initialForeground < 32; i += 4)
      if (
        Math.abs(a.data[i] - a.data[0]) +
          Math.abs(a.data[i + 1] - a.data[1]) +
          Math.abs(a.data[i + 2] - a.data[2]) >
        24
      )
        initialForeground++
    view.initialForegroundPixelsAtLeast = initialForeground
    view.overflow =
      Math.max(
        view.before.documentWidth,
        view.before.bodyWidth,
        view.after.documentWidth,
        view.after.bodyWidth,
      ) >
      viewport.width + 2
    view.behaviorPassed = Math.max(...Object.values(view.activity)) >= 0.00002
    view.passed =
      (item.reconstruction.probe?.action !== 'type-and-submit' || view.processingObserved) &&
      (item.reconstruction.probe?.action !== 'edit-and-bold' || view.editorBold) &&
      !errors.length &&
      !blocked.length &&
      !view.overflow &&
      !view.after.brokenImages.length &&
      foreground >= 32 &&
      initialForeground >= 32 &&
      view.behaviorPassed &&
      view.sandbox === 'allow-scripts'
    view.captureSha256 = { first: hash(first), second: hash(second), input: hash(inputCapture) }
    const folder = path.join(stage, 'evidence', slug, item.version, evidenceRunId)
    await mkdir(folder, { recursive: true })
    for (const [name, data] of [
      ['first', first],
      ['second', second],
      ['input', inputCapture],
    ]) {
      const target = path.join(folder, `${name}-${viewport.width}-${run}.png`)
      await writeFile(target, data)
      ;(view.capturePaths ??= {})[name] = path.relative(workspaceRoot, target).replaceAll('\\', '/')
    }
  } catch (e) {
    view.failure = e.stack
    view.timedOut = timedOut
    view.passed = false
  } finally {
    clearTimeout(watchdog)
    await p.close().catch(() => {})
  }
  return view
}
async function worker() {
  const chosen = process.env.RESPONSIVE_V3_SLUGS?.split(',')
  const entries = Object.entries(catalog).filter(([slug]) => !chosen || chosen.includes(slug))
  while (cursor < entries.length) {
    const [slug, item] = entries[cursor++]
    if (!/^[a-z0-9-]+$/i.test(slug) || !/^[a-f0-9]{20}$/.test(item.version))
      throw Error('INVALID_SNAPSHOT_IDENTITY')
    if (
      item.hashes.some(
        (f) =>
          !f.path.startsWith('/') ||
          f.path.includes('\\') ||
          f.path.split('/').includes('..') ||
          f.path.includes('\0'),
      )
    )
      throw Error('UNSAFE_SNAPSHOT_FILE_PATH')
    const record = {
      slug,
      title: item.title,
      version: item.version,
      entryDocument: item.entryDocument ?? 'index',
      documentPath: runtimeDocumentPath(slug, item.version, item.entryDocument),
      sourceSignature: item.sourceSignature,
      artifactSha256: hash(JSON.stringify(item.hashes)),
      moduleSha256: item.reconstruction.moduleSha256,
      proofBasis: item.reconstruction.proofBasis ?? 'original-source-motion-or-native-input',
      originalStatic: !!item.reconstruction.originalStatic,
      files: item.hashes,
      views: [],
    }
    try {
      for (const file of item.hashes)
        if (
          hash(await readFile(path.join(stage, 'runtime', slug, item.version, file.path))) !==
          file.sha256
        )
          throw Error('INPUT_ARTIFACT_MISMATCH')
      assertReconstructionMetadata(
        JSON.parse(
          await readFile(
            path.join(stage, 'runtime', slug, item.version, 'RECONSTRUCTION.json'),
            'utf8',
          ),
        ),
        item.canonicalUrl,
      )
      await assertDeployableFiles(path.join(stage, 'runtime', slug, item.version), item.hashes)
      for (const file of item.hashes.filter((f) => /[.](?:m?js|html)$/i.test(f.path))) {
        const reason = historicalRestrictedLibraryReason(
          await readFile(path.join(stage, 'runtime', slug, item.version, file.path)),
        )
        if (reason) throw Error(reason + ': ' + file.path)
      }
    } catch (error) {
      record.passed = false
      record.entryComplete = true
      record.preflightFailure = error.message
      record.runtimeExecuted = false
      report.items.push(record)
      await persist()
      console.log(slug, false, 'PRE_RUNTIME_BLOCK', error.message)
      continue
    }
    record.runtimeExecuted = true
    report.items.push(record)
    for (const v of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ])
      for (const run of [1, 2]) record.views.push(await capture(slug, item, v, run))
    record.passed = record.views.every((v) => v.passed)
    record.entryComplete = true
    console.log(
      slug,
      record.passed,
      record.views
        .filter((v) => !v.passed)
        .map((v) => ({
          w: v.width,
          overflow: v.overflow,
          errors: v.errors,
          blocked: v.blocked,
          activity: v.activity,
        })),
    )
    await persist()
  }
}
try {
  await Promise.all(
    Array.from(
      { length: Math.min(2, Math.max(1, Number(process.env.RESPONSIVE_V3_WORKERS) || 1)) },
      worker,
    ),
  )
  report.complete = true
  await persist()
  console.log('passed', report.items.filter((i) => i.passed).length, '/', report.items.length)
} finally {
  await b.close()
}
