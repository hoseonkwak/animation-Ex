// Observe successful requests made by the original public result frame. Never
// grant a guessed host or disable CSP to make a broken preview appear healthy.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { chromium } from '@playwright/test'
import { appRoot, evidenceRoot, rawDirectory } from './self-hosted-paths.mjs'
import { atomicJson } from './atomic-json.mjs'

const load = async (file) => JSON.parse(await readFile(file, 'utf8'))
const manifest = await load(path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_ACQUISITION.json'))
const release = await load(path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_RELEASE.json'))
const catalog = await load(path.join(appRoot, '.wrangler/internal-preview-catalog/catalog.json'))
const signature = (item) =>
  createHash('sha256')
    .update(JSON.stringify(item.files.map((file) => ({ path: file.path, sha256: file.sha256 }))))
    .digest('hex')
const publicOrigin = (value) => {
  try {
    const url = new URL(value)
    if (
      url.protocol !== 'https:' ||
      !url.hostname.includes('.') ||
      /^[\d.[\]:]+$/.test(url.hostname) ||
      /(^|\.)(localhost|local|internal|codepen\.io|cdpn\.io|codepen\.dev|codepenusercontent\.com|pens\.io)$/.test(
        url.hostname,
      )
    )
      return null
    return url.origin
  } catch {
    return null
  }
}
const targets = []
const assetUrl = (value) => {
  try {
    const url = new URL(value)
    url.hash = ''
    return url.protocol === 'https:' &&
      (['assets.codepen.io', 's.cdpn.io'].includes(url.hostname) ||
        (url.hostname === 'codepen.io' &&
          /^\/[\w-]+\/pen\/[\w-]+(?:\/[\w-]+)?\.(js|css)$/.test(url.pathname)))
      ? url.href
      : null
  } catch {
    return null
  }
}
for (const item of manifest.items.filter(
  (entry) => entry.status === 'acquired' && entry.legacyCompiled,
)) {
  const staged = catalog[item.slug]
  const proof = release.items.find(
    (entry) => entry.slug === item.slug && entry.version === staged?.version,
  )
  if (!proof) continue
  const missing = new Set()
  const missingAssets = new Set()
  const missingTransportUrls = new Set()
  for (const view of proof.views)
    for (const error of view.localErrors) {
      const match = error.match(
        /^(?:Loading the (?:image|script|stylesheet|font)|Connecting to) '([^']+)' violates/,
      )
      if (match?.[1].startsWith('http://')) {
        const secure = new URL(match[1])
        secure.protocol = 'https:'
        if (publicOrigin(secure.href)) missingTransportUrls.add(secure.href)
      }
      const origin = match && publicOrigin(match[1])
      if (origin && !staged.origins.includes(origin)) missing.add(origin)
      const asset = match && assetUrl(match[1])
      if (asset) missingAssets.add(asset)
    }
  if (missing.size || missingAssets.size || missingTransportUrls.size)
    targets.push({
      item,
      missing: [...missing],
      missingAssets: [...missingAssets],
      missingTransportUrls: [...missingTransportUrls],
    })
}
console.log('Original resource discovery targets:', targets.length)
if (process.argv.includes('--list-only')) process.exit(0)
const browser = await chromium.launch()
let cursor = 0,
  nextRequest = 0,
  stopped = false,
  completed = 0
async function worker() {
  while (cursor < targets.length && !stopped) {
    const { item, missing, missingAssets, missingTransportUrls } = targets[cursor++]
    const output = path.join(rawDirectory, item.slug, 'observed-resources.json')
    const sourceSignature = signature(item)
    let previous = null
    try {
      previous = await load(output)
      if (
        previous.sourceSignature === sourceSignature &&
        previous.complete &&
        (previous.policyVersion === 'original-successful-resources-v5' ||
          (previous.policyVersion === 'original-successful-resources-v4' &&
            !missingTransportUrls.length))
      )
        continue
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    const reusable =
      previous?.complete &&
      previous.sourceSignature === sourceSignature &&
      previous.referenceUrl === item.referenceUrl &&
      previous.sourceDocumentSha256 === item.sourceDocument.sha256
    const evidence = {
      checkedAt: new Date().toISOString(),
      sourceSignature,
      referenceUrl: item.referenceUrl,
      sourceDocumentSha256: item.sourceDocument.sha256,
      complete: false,
      policyVersion: 'original-successful-resources-v5',
      resources: reusable ? [...previous.resources] : [],
      origins: reusable ? [...previous.origins] : [],
    }
    const context = await browser.newContext()
    const captures = []
    try {
      const page = await context.newPage()
      await page.clock.install({ time: new Date('2026-12-03T00:00:00.000Z') })
      await page.clock.pauseAt(new Date('2026-12-03T00:00:01.000Z'))
      page.on('response', (response) => {
        try {
          if (
            [403, 429].includes(response.status()) &&
            (assetUrl(response.url()) ||
              new URL(response.url()).origin === new URL(item.referenceUrl).origin)
          ) {
            stopped = true
            evidence.accessStop = { url: response.url(), status: response.status() }
          }
          if (response.status() < 200 || response.status() >= 300) return
          const frame = response.frame()
          if (frame.url() !== 'about:srcdoc' || frame.parentFrame() !== page.mainFrame()) return
          const origin = publicOrigin(response.url())
          let requested = response.request()
          while (requested.redirectedFrom()) requested = requested.redirectedFrom()
          const asset = assetUrl(requested.url())
          const transport = missingTransportUrls.includes(response.url())
          if (
            !(origin && missing.includes(origin)) &&
            !(asset && missingAssets.includes(asset)) &&
            !transport
          )
            return
          const request = response.request()
          const resource = {
            url: response.url(),
            ...(asset ? { sourceUrl: asset } : {}),
            ...(transport
              ? { transportUpgradeFrom: response.url().replace(/^https:/, 'http:') }
              : {}),
            status: response.status(),
            resourceType: request.resourceType(),
            frame: 'original-result-srcdoc',
          }
          evidence.resources = evidence.resources.filter(
            (previous) =>
              previous.url !== resource.url || previous.sourceUrl !== resource.sourceUrl,
          )
          evidence.resources.push(resource)
          if (
            asset &&
            missingAssets.includes(asset) &&
            /\.(js|css|json)$/.test(new URL(asset).pathname)
          ) {
            captures.push(
              (async () => {
                try {
                  const bytes = await response.body()
                  const type = response.headers()['content-type'] ?? ''
                  const extension = path.posix.extname(new URL(asset).pathname)
                  if (
                    bytes.length > 5_000_000 ||
                    !(extension === '.css'
                      ? type.includes('text/css')
                      : extension === '.json'
                        ? type.includes('json')
                        : /javascript|ecmascript/.test(type))
                  )
                    throw new Error('OBSERVED_RESOURCE_TYPE_OR_SIZE')
                  const sha256 = createHash('sha256').update(bytes).digest('hex')
                  const filePath = '/__observed_assets__/' + sha256 + extension
                  const output = path.join(rawDirectory, item.slug, 'files', filePath)
                  await mkdir(path.dirname(output), { recursive: true })
                  await writeFile(output, bytes)
                  resource.capture = {
                    path: filePath,
                    sha256,
                    bytes: bytes.length,
                    contentType: type,
                  }
                } catch (error) {
                  resource.captureFailure = error.message
                }
              })(),
            )
          }
          if (origin && !evidence.origins.includes(origin)) evidence.origins.push(origin)
        } catch {
          /* Detached frames cannot create permissions. */
        }
      })
      const slot = Math.max(Date.now(), nextRequest)
      nextRequest = slot + 550
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, slot - Date.now())))
      if (stopped) break
      const response = await page.goto(item.referenceUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 20000,
      })
      evidence.httpStatus = response.status()
      if ([403, 429].includes(response.status())) {
        stopped = true
        throw new Error('REFERENCE_ACCESS_STOP_' + response.status())
      }
      if (!response.ok()) throw new Error('REFERENCE_HTTP_' + response.status())
      const referenceBytes = await response.body()
      evidence.referenceResponse = {
        url: response.url(),
        sha256: createHash('sha256').update(referenceBytes).digest('hex'),
        bytes: referenceBytes.length,
      }
      await page
        .frameLocator('iframe.result-iframe')
        .locator('body')
        .waitFor({ state: 'attached', timeout: 15000 })
      await page.waitForLoadState('networkidle', { timeout: 10000 })
      const scope = page.frameLocator('iframe.result-iframe')
      for (const milliseconds of [2500, 3000]) {
        await page.clock.fastForward(milliseconds === 2500 ? 2500 : 500)
        await scope.locator('body').evaluate((_, time) => {
          for (const animation of document.getAnimations())
            if (
              animation instanceof CSSAnimation &&
              (typeof animation.currentTime === 'number' || animation.currentTime === null)
            ) {
              animation.pause()
              animation.currentTime = time
            }
          void document.body.getBoundingClientRect()
        }, milliseconds)
        await page.waitForLoadState('networkidle', { timeout: 10000 })
      }
      await Promise.all(captures)
      evidence.complete = !evidence.accessStop
    } catch (error) {
      evidence.failureCode = error.message
    } finally {
      await Promise.all(captures)
      await context.close()
    }
    await atomicJson(output, evidence)
    completed++
    if (completed % 10 === 0) console.log('Observed', completed, '/', targets.length)
  }
}
try {
  await Promise.all(Array.from({ length: 4 }, () => worker()))
} finally {
  await browser.close()
}
console.log('Observed resource checks:', completed, 'stopped:', stopped)
