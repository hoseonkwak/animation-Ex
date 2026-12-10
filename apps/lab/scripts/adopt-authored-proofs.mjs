import { runtimeDocumentPath } from '../src/shared/internalPreviewDocument.ts'
import {
  reviewedClipType,
  acceptReviewedClip,
  clipReviewFor,
  measureReviewedClip,
} from './reviewed-clip-boundaries.mjs'
import { assertDeployableFiles, assertReconstructionMetadata } from './deployable-assets.mjs'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { chromium } from '@playwright/test'
import { captureRuntimeSurface, runtimeDocumentMatches } from './runtime-surface-capture.mjs'
import { atomicJson } from './atomic-json.mjs'
import { verifiedAuthoredFeatureRuns } from './authored-feature-proof.mjs'
import { mergeLegacy74FeatureProofs } from './prepare-legacy74-controls.mjs'
import { mergeLegacy74StarsFeatureProofs } from './prepare-legacy74-stars.mjs'
import { mergeLegacy74SecondFeatureProofs } from './prepare-legacy74-controls-v2.mjs'
import { mergeLegacy74ThirdFeatureProofs } from './prepare-legacy74-controls-v3.mjs'
import { mergeLegacy74FourthFeatureProofs } from './prepare-legacy74-controls-v4.mjs'
import { mergeLegacy74FifthFeatureProofs } from './prepare-legacy74-controls-v5.mjs'
import { mergeLegacy74SixthFeatureProofs } from './prepare-legacy74-controls-v6.mjs'
import { mergeLegacy74SeventhFeatureProofs } from './prepare-legacy74-controls-v7.mjs'
import { mergeLegacy74NinthFeatureProofs } from './prepare-legacy74-controls-v9.mjs'
import { mergeLegacy74EighthFeatureProofs } from './prepare-legacy74-controls-v8.mjs'
import { mergeLegacy74TenthFeatureProofs } from './prepare-legacy74-controls-v10.mjs'
import {
  evidenceRoot,
  stageDirectory,
  releaseReportPath,
  reconstructionMode,
  appRoot,
} from './self-hosted-paths.mjs'
if (!reconstructionMode) throw new Error('RECONSTRUCTION_MODE_REQUIRED')
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const catalog = JSON.parse(await readFile(path.join(stageDirectory, 'catalog.json'), 'utf8'))
const report = JSON.parse(await readFile(releaseReportPath, 'utf8'))
if (!report.complete) throw new Error('INCOMPLETE_OTHER_VERIFICATION')
const previousSemantic = await mergeLegacy74SecondFeatureProofs(
  await mergeLegacy74StarsFeatureProofs(
    await mergeLegacy74FeatureProofs(
      JSON.parse(
        await readFile(
          path.join(evidenceRoot, 'SELF_HOSTED_AUTHORED_BEHAVIOR_2026-12-08.json'),
          'utf8',
        ),
      ),
      appRoot,
    ),
    appRoot,
  ),
  appRoot,
)
const thirdSemantic = await mergeLegacy74ThirdFeatureProofs(previousSemantic, appRoot)
const fourthSemantic = await mergeLegacy74FourthFeatureProofs(thirdSemantic, appRoot)
const fifthSemantic = await mergeLegacy74FifthFeatureProofs(fourthSemantic, appRoot)
const sixthSemantic = await mergeLegacy74SixthFeatureProofs(fifthSemantic, appRoot)
const seventhSemantic = await mergeLegacy74SeventhFeatureProofs(sixthSemantic, appRoot)
const eighthSemantic = await mergeLegacy74EighthFeatureProofs(seventhSemantic, appRoot)
const ninthSemantic = await mergeLegacy74NinthFeatureProofs(eighthSemantic, appRoot)
const semantic = await mergeLegacy74TenthFeatureProofs(ninthSemantic, appRoot)
const legacy74TenthSlugs = new Set(
  JSON.parse(
    await readFile(path.join(appRoot, 'content/legacy74-reconstructions/TENTH_PLAN.json'), 'utf8'),
  ).items.map((plan) => plan.slug),
)
const legacy74EighthSlugs = new Set(
  JSON.parse(
    await readFile(path.join(appRoot, 'content/legacy74-reconstructions/EIGHTH_PLAN.json'), 'utf8'),
  ).items.map((plan) => plan.slug),
)
const legacy74NinthSlugs = new Set(
  JSON.parse(
    await readFile(path.join(appRoot, 'content/legacy74-reconstructions/NINTH_PLAN.json'), 'utf8'),
  ).items.map((plan) => plan.slug),
)
const legacy74SeventhSlugs = new Set(
  JSON.parse(
    await readFile(
      path.join(appRoot, 'content/legacy74-reconstructions/SEVENTH_PLAN.json'),
      'utf8',
    ),
  ).items.map((plan) => plan.slug),
)
const legacy74SixthSlugs = new Set(
  JSON.parse(
    await readFile(path.join(appRoot, 'content/legacy74-reconstructions/SIXTH_PLAN.json'), 'utf8'),
  ).items.map((plan) => plan.slug),
)
const legacy74FifthSlugs = new Set(
  JSON.parse(
    await readFile(path.join(appRoot, 'content/legacy74-reconstructions/FIFTH_PLAN.json'), 'utf8'),
  ).items.map((plan) => plan.slug),
)
const legacy74FourthSlugs = new Set(
  JSON.parse(
    await readFile(path.join(appRoot, 'content/legacy74-reconstructions/FOURTH_PLAN.json'), 'utf8'),
  ).items.map((plan) => plan.slug),
)
const legacy74ThirdSlugs = new Set(
  JSON.parse(
    await readFile(path.join(appRoot, 'content/legacy74-reconstructions/THIRD_PLAN.json'), 'utf8'),
  ).items.map((plan) => plan.slug),
)
const legacy74FeatureSlugs = new Set(
  JSON.parse(
    await readFile(path.join(appRoot, 'content/legacy74-reconstructions/PLAN.json'), 'utf8'),
  ).items.map((plan) => plan.slug),
)
const legacy74StarSlugs = new Set(
  JSON.parse(
    await readFile(path.join(appRoot, 'content/legacy74-reconstructions/STAR_PLAN.json'), 'utf8'),
  ).items.map((plan) => plan.slug),
)
const legacy74SecondSlugs = new Set(
  JSON.parse(
    await readFile(path.join(appRoot, 'content/legacy74-reconstructions/SECOND_PLAN.json'), 'utf8'),
  ).items.map((plan) => plan.slug),
)
const clipReview = JSON.parse(
  await readFile(path.join(evidenceRoot, 'SELF_HOSTED_VISUAL_CLIP_REVIEW_V1.json'), 'utf8'),
)
const sceneReview = JSON.parse(
  await readFile(
    path.join(evidenceRoot, 'SELF_HOSTED_EXISTING_VISUALS_LOCAL_V6_BEHAVIOR.json'),
    'utf8',
  ),
)
if (!semantic.complete) throw new Error('INCOMPLETE_FEATURE_REPORT')
const targets = Object.entries(catalog).filter(
  ([slug, item]) =>
    (!process.env.FEATURE_SLUGS || process.env.FEATURE_SLUGS.split(',').includes(slug)) &&
    ['authored', 'adapted-original'].includes(item.reconstruction?.kind) &&
    (item.reconstruction.kind === 'authored' ||
      [
        { width: 1280, height: 800 },
        { width: 390, height: 844 },
      ].every((viewport) =>
        verifiedAuthoredFeatureRuns(
          semantic,
          {
            slug,
            version: item.version,
            sourceSignature: item.reconstruction.sourceSignature,
            artifactSha256: hash(JSON.stringify(item.hashes)),
          },
          viewport,
        ),
      )) &&
    !report.items.some(
      (row) =>
        process.env.FEATURE_REFRESH_PROOF !== '1' &&
        row.slug === slug &&
        row.version === item.version &&
        row.reconstructionPassed &&
        row.repeatValidation?.passed,
    ),
)
const browser = await chromium.launch()
report.complete = false
report.checkedAt = new Date().toISOString()
let saves = Promise.resolve()
const persist = () => {
  saves = saves.then(() => atomicJson(releaseReportPath, report))
  return saves
}
let cursor = 0
try {
  async function worker() {
    while (cursor < targets.length) {
      const [slug, item] = targets[cursor++]
      const artifactSha256 = hash(JSON.stringify(item.hashes))
      const identity = {
        slug,
        version: item.version,
        artifactSha256,
        sourceSignature: item.reconstruction.sourceSignature,
      }
      const result = {
        slug,
        version: item.version,
        artifactSha256,
        files: item.hashes,
        clockMode: 'real-clock',
        surfaceWaitMs: 2500,
        maximumAdditionalSurfaceWaitMs: 1400,
        entryDocument: item.entryDocument ?? 'index',
        validator: 'reconstruction-feature-probe-real-clock-v6',
        reconstruction: item.reconstruction,
        referenceComparison: 'not-verified',
        runtime: 'failed',
        visual: 'not-applicable',
        reconstructionPassed: false,
        views: [],
        entryComplete: false,
      }
      report.items = report.items.filter((row) => row.slug !== slug)
      report.items.push(result)
      try {
        for (const file of item.hashes) {
          const bytes = await readFile(
            path.join(stageDirectory, 'runtime', slug, item.version, file.path),
          )
          if (hash(bytes) !== file.sha256) throw new Error('PACKAGED_FILE_HASH_MISMATCH')
        }
        await assertDeployableFiles(
          path.join(stageDirectory, 'runtime', slug, item.version),
          item.hashes,
        )
        assertReconstructionMetadata(
          JSON.parse(
            await readFile(
              path.join(stageDirectory, 'runtime', slug, item.version, 'RECONSTRUCTION.json'),
              'utf8',
            ),
          ),
          item.canonicalUrl,
        )
        const beforeAfter = []
        for (const viewport of [
          { width: 1280, height: 800 },
          { width: 390, height: 844 },
        ]) {
          const featureRuns = verifiedAuthoredFeatureRuns(semantic, identity, viewport)
          if (!featureRuns)
            throw new Error('EXACT_TWO_RUN_FEATURE_PROOF_MISSING: ' + viewport.width)
          const page = await browser.newPage({ viewport }),
            errors = [],
            blocked = []
          page.setDefaultTimeout(20000)
          page.on('pageerror', (error) => errors.push(error.message))
          page.on('console', (message) => {
            if (message.type() === 'error') errors.push(message.text())
          })
          page.on('response', (response) => {
            if (response.status() >= 400)
              errors.push('HTTP_' + response.status() + ': ' + response.url())
          })
          await page.route('**/*', (route) => {
            if (
              new URL(route.request().url()).origin === 'http://127.0.0.1:5175' &&
              ['GET', 'HEAD'].includes(route.request().method())
            )
              return route.continue()
            blocked.push(route.request().url())
            return route.abort()
          })
          try {
            await page.goto('http://127.0.0.1:5175/__verify__')
            const url =
              'http://127.0.0.1:5175' + runtimeDocumentPath(slug, item.version, item.entryDocument)
            await page.locator('iframe').evaluate((element, url) => {
              element.src = url
            }, url)
            const frame = await (await page.locator('iframe').elementHandle()).contentFrame()
            await frame.waitForURL((actual) => runtimeDocumentMatches(actual, url), {
              waitUntil: 'load',
            })
            if ((await page.locator('iframe').getAttribute('sandbox')) !== 'allow-scripts')
              throw new Error('SANDBOX_MISMATCH')
            const scope = page.frameLocator('iframe')
            await scope.locator('body').evaluate(() => document.fonts.ready.then(() => true))
            // Source intros may intentionally start after 1.2 seconds; observe after entry.
            await page.waitForTimeout(2500)
            const surface = await captureRuntimeSurface(
              () => page.locator('iframe').screenshot(),
              (ms) => page.waitForTimeout(ms),
            )
            const { bytes, foreground } = surface
            if (!runtimeDocumentMatches(frame.url(), url))
              throw new Error('RUNTIME_DOCUMENT_CHANGED')
            const content = await scope.locator('body').evaluate((body) => ({
              children: body.children.length,
              text: body.innerText,
              documentWidth: document.documentElement.scrollWidth,
              bodyWidth: body.scrollWidth,
              overflow:
                Math.max(document.documentElement.scrollWidth, body.scrollWidth) > innerWidth + 2,
            }))
            const clipType = reviewedClipType(slug)
            if (content.overflow && clipType) {
              const current = await scope.locator('body').evaluate(measureReviewedClip, clipType)
              content.intentionalClipReview = acceptReviewedClip(
                clipReviewFor([clipReview, sceneReview], identity),
                identity,
                viewport,
                current,
              )
            }
            if (
              errors.length ||
              blocked.length ||
              (content.overflow && !content.intentionalClipReview) ||
              !content.children ||
              foreground < 32
            )
              throw new Error(
                'ROOT_SURFACE_VALIDATION_FAILED: ' +
                  JSON.stringify({ errors, blocked, content, foreground }),
              )
            const directory = path.join(stageDirectory, 'evidence', slug)
            await mkdir(directory, { recursive: true })
            await writeFile(path.join(directory, `local-${viewport.width}.png`), bytes)
            result.views.push({
              ...viewport,
              runtimePassed: true,
              visualPassed: false,
              localErrors: [],
              referenceErrors: ['RECONSTRUCTED_NOT_ORIGINAL_COMPARISON'],
              blockedCodepen: [],
              localContent: content,
              contentRendered: true,
              foregroundPixelsAtLeast: foreground,
              surfaceCaptures: surface.captures,
              documentUrl: frame.url(),
              expectedDocumentUrl: url,
              activityObserved: true,
              activityBasis: 'same-artifact-two-independent-feature-runs',
              featureRuns,
              captureSha256: {
                local: hash(bytes),
                featureBefore: featureRuns[0].captureSha256.first,
                featureAfter: featureRuns[0].captureSha256.after,
              },
              differingPixelRatio: null,
            })
            beforeAfter.push({ width: viewport.width, runs: featureRuns })
          } finally {
            await page.close()
          }
        }
        result.runtime = 'passed'
        result.reconstructionPassed = true
        result.repeatValidation = {
          passed: true,
          version: item.version,
          artifactSha256,
          clockMode: 'real-clock',
          firstCheckedAt:
            semantic.items.find((row) => row.slug === slug && row.version === item.version)
              ?.sourceCheckedAt ??
            semantic.integratedAt ??
            semantic.checkedAt,
          secondCheckedAt:
            semantic.items.find((row) => row.slug === slug && row.version === item.version)
              ?.sourceCheckedAt ??
            semantic.integratedAt ??
            semantic.checkedAt,
          evidence: legacy74TenthSlugs.has(slug)
            ? 'SELF_HOSTED_LEGACY74_CONTROLS_TENTH_BEHAVIOR_2026-12-10.json'
            : legacy74EighthSlugs.has(slug)
              ? 'SELF_HOSTED_LEGACY74_CONTROLS_EIGHTH_BEHAVIOR_2026-12-10.json'
              : legacy74NinthSlugs.has(slug)
                ? 'SELF_HOSTED_LEGACY74_CONTROLS_NINTH_BEHAVIOR_2026-12-10.json'
                : legacy74SeventhSlugs.has(slug)
                  ? 'SELF_HOSTED_LEGACY74_CONTROLS_SEVENTH_BEHAVIOR_2026-12-10.json'
                  : legacy74SixthSlugs.has(slug)
                    ? 'SELF_HOSTED_LEGACY74_CONTROLS_SIXTH_BEHAVIOR_2026-12-10.json'
                    : legacy74FifthSlugs.has(slug)
                      ? 'SELF_HOSTED_LEGACY74_CONTROLS_FIFTH_BEHAVIOR_2026-12-10.json'
                      : legacy74FourthSlugs.has(slug)
                        ? 'SELF_HOSTED_LEGACY74_CONTROLS_FOURTH_BEHAVIOR_2026-12-10.json'
                        : legacy74ThirdSlugs.has(slug)
                          ? 'SELF_HOSTED_LEGACY74_CONTROLS_THIRD_BEHAVIOR_2026-12-10.json'
                          : legacy74SecondSlugs.has(slug)
                            ? 'SELF_HOSTED_LEGACY74_CONTROLS_SECOND_BEHAVIOR_2026-12-10.json'
                            : legacy74StarSlugs.has(slug)
                              ? 'SELF_HOSTED_LEGACY74_STARS_BEHAVIOR_2026-12-10.json'
                              : legacy74FeatureSlugs.has(slug)
                                ? 'SELF_HOSTED_LEGACY74_CONTROLS_BEHAVIOR_2026-12-10.json'
                                : 'SELF_HOSTED_AUTHORED_BEHAVIOR_2026-12-08.json',
          independentRuns: [1, 2],
          timestampMeaning:
            'source report timestamp; independent run numbers are recorded separately',
          views: beforeAfter,
        }
      } catch (error) {
        result.failureCode = error.message
      }
      result.entryComplete = true
      console.log(slug, result.runtime, result.failureCode ?? 'feature-proof-confirmed')
      await persist()
    }
  }
  await Promise.all([worker(), worker()])
  report.complete = true
  report.passed = report.items.filter(
    (row) => row.runtime === 'passed' && row.reconstructionPassed,
  ).length
  await persist()
} finally {
  await browser.close()
}
console.log(
  'Feature-proof adopted:',
  report.items.filter(
    (row) =>
      [
        'authored-feature-probe-real-clock-v1',
        'reconstruction-feature-probe-real-clock-v2',
        'reconstruction-feature-probe-real-clock-v3',
        'reconstruction-feature-probe-real-clock-v4',
        'reconstruction-feature-probe-real-clock-v5',
        'reconstruction-feature-probe-real-clock-v6',
      ].includes(row.validator) && row.reconstructionPassed,
  ).length,
)
