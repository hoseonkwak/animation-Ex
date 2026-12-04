import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { legacyPreviewUrl, legacyRedirectUrl, extractLegacyPreview } from './legacy-preview.mjs'
import { appRoot, evidenceRoot, rawDirectory } from './self-hosted-paths.mjs'
import { atomicJson } from './atomic-json.mjs'

const inventoryFile = path.join(appRoot, '.wrangler/self-hosted-expansion/inventory.json')
const manifestFile = path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_ACQUISITION.json')
const inventory = JSON.parse(await readFile(inventoryFile, 'utf8'))
const manifest = JSON.parse(await readFile(manifestFile, 'utf8'))
const only = process.env.LEGACY_SLUGS?.split(',')
const limit = Number(process.env.LEGACY_BATCH_SIZE ?? 3009)
if (!Number.isInteger(limit) || limit < 1 || limit > 10000) throw new Error('INVALID_BATCH_LIMIT')
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let writes = Promise.resolve()
const save = () => {
  writes = writes.then(async () => {
    await atomicJson(manifestFile, manifest)
  })
  return writes
}
let count = 0
let completed = 0
let nextRequest = 0
let cursor = 0
let stopped = false
manifest.legacyRun = {
  startedAt: new Date().toISOString(),
  concurrency: 3,
  minIntervalMs: 550,
  complete: false,
}
async function worker() {
  while (cursor < inventory.items.length && !stopped) {
    const item = inventory.items[cursor++]
    const record = manifest.items.find((x) => x.slug === item.slug)
    if (!record || record.status === 'acquired' || (only && !only.includes(item.slug))) continue
    try {
      const directory = path.join(rawDirectory, item.slug)
      const cached = JSON.parse(await readFile(path.join(directory, 'source.json'), 'utf8'))
      if (
        cached.legacyCompiled &&
        cached.status === 'acquired' &&
        cached.slug === item.slug &&
        digest(await readFile(path.join(directory, 'files/index.html'))) ===
          cached.files[0].sha256 &&
        digest(await readFile(path.join(directory, 'source-document.html'))) ===
          cached.sourceDocument.sha256
      ) {
        Object.assign(record, cached)
        record.legacyAttempt.result = 'acquired'
        continue
      }
    } catch {
      /* No complete, hash-verified checkpoint for this entry. */
    }
    const recoverRedirect =
      process.env.LEGACY_REPAIR_REDIRECTS === '1' &&
      record.legacyAttempt?.httpStatus >= 300 &&
      record.legacyAttempt?.httpStatus < 400 &&
      !record.legacyAttempt?.redirects
    const recoverIdentity =
      process.env.LEGACY_REPAIR_IDENTITY === '1' &&
      record.legacyAttempt?.failureCode === 'COMPILED_PEN_IDENTITY_MISMATCH'
    if (
      (record.legacyAttempt?.result === 'failed' && !recoverRedirect && !recoverIdentity) ||
      record.legacyAttempt?.result === 'blocked'
    )
      continue
    if (count >= limit) break
    const url = legacyPreviewUrl(item.preview.embedUrl)
    const slot = Math.max(Date.now(), nextRequest)
    nextRequest = slot + 550
    await delay(Math.max(0, slot - Date.now()))
    if (stopped || count >= limit) break
    count++
    record.legacyAttempt = { url, checkedAt: new Date().toISOString(), result: 'running' }
    try {
      let finalUrl = url
      let response = await fetch(finalUrl, {
        redirect: 'manual',
        signal: AbortSignal.timeout(20000),
      })
      record.legacyAttempt.httpStatus = response.status
      record.legacyAttempt.location = response.headers.get('location')
      const redirects = []
      while (
        [301, 302, 303, 307, 308].includes(response.status) &&
        response.headers.get('location')
      ) {
        if (redirects.length >= 5) throw new Error('COMPILED_REDIRECT_LIMIT')
        const target = legacyRedirectUrl(finalUrl, response.headers.get('location'))
        redirects.push({ from: finalUrl, to: target, status: response.status })
        record.legacyAttempt.redirects = redirects
        const redirectSlot = Math.max(Date.now(), nextRequest)
        nextRequest = redirectSlot + 550
        await delay(Math.max(0, redirectSlot - Date.now()))
        if (stopped) throw new Error('COMPILED_SOURCE_STOPPED_DURING_REDIRECT')
        finalUrl = target
        response = await fetch(finalUrl, { redirect: 'manual', signal: AbortSignal.timeout(20000) })
        record.legacyAttempt.httpStatus = response.status
      }
      if ([403, 429].includes(response.status)) {
        record.legacyAttempt.failureCode = 'COMPILED_SOURCE_ACCESS_STOP_' + response.status
        record.legacyAttempt.result = 'blocked'
        stopped = true
        await save()
        console.log('stopped', item.slug, record.legacyAttempt.failureCode)
        break
      }
      if (response.status !== 200) throw new Error('COMPILED_SOURCE_HTTP_' + response.status)
      const wrapper = Buffer.from(await response.arrayBuffer())
      if (wrapper.length > 5000000) throw new Error('COMPILED_DOCUMENT_TOO_LARGE')
      const directory = path.join(rawDirectory, item.slug)
      await mkdir(path.join(directory, 'files'), { recursive: true })
      await writeFile(path.join(directory, 'source-document.html'), wrapper)
      record.lastCompiledResponse = {
        url: finalUrl,
        sha256: digest(wrapper),
        bytes: wrapper.length,
      }
      const penId = new URL(finalUrl).pathname.split('/').at(-1)
      const compiled = extractLegacyPreview(wrapper.toString('utf8'), penId, finalUrl)
      let source = item.source
      if (!source) {
        const detailResponse = await fetch(
          `https://kwak-motion-lab-production.kwak-motion-lab.workers.dev/api/v1/examples/${item.slug}`,
          { signal: AbortSignal.timeout(20000) },
        )
        if (!detailResponse.ok) throw new Error('PUBLIC_DETAIL_HTTP_' + detailResponse.status)
        source = (await detailResponse.json()).data.source
      }
      if (source.licenseCode !== 'MIT') throw new Error('SOURCE_LICENSE_REQUIRES_REVIEW')
      await writeFile(path.join(directory, 'files/index.html'), compiled.html)
      Object.assign(record, {
        source,
        status: 'acquired',
        rawOrigin: 'https://cdpn.io',
        referenceUrl: finalUrl,
        referenceFrame: 'iframe.result-iframe',
        legacyCompiled: true,
        normalizationVersion: compiled.normalizationVersion,
        sourceDocument: {
          url: finalUrl,
          requestedUrl: url,
          sha256: digest(wrapper),
          bytes: wrapper.length,
          resolvedCanonicalUrl: compiled.canonicalUrl,
          ...(compiled.aliasEvidence ? { aliasEvidence: compiled.aliasEvidence } : {}),
        },
        files: [
          {
            path: '/index.html',
            sourceUrl: finalUrl,
            contentType: 'text/html; charset=utf-8',
            sha256: digest(compiled.html),
            bytes: Buffer.byteLength(compiled.html),
          },
        ],
        externalOrigins: compiled.origins,
        totalBytes: Buffer.byteLength(compiled.html),
      })
      delete record.failureCode
      delete record.failedUrl
      record.legacyAttempt.result = 'acquired'
      await writeFile(path.join(directory, 'source.json'), JSON.stringify(record, null, 2) + '\n')
    } catch (error) {
      record.legacyAttempt.failureCode = error.message
      record.legacyAttempt.result = 'failed'
      record.status = 'failed'
      record.failureCode = error.message
    }
    completed++
    manifest.legacyRun.processed = count
    if (completed % 10 === 0) {
      await save()
      console.log(
        'processed',
        count,
        'acquired',
        manifest.items.filter((x) => x.status === 'acquired').length,
        'last',
        item.slug,
        record.legacyAttempt.result,
      )
    }
  }
}
await save()
await Promise.all(Array.from({ length: 3 }, () => worker()))
manifest.legacyRun.complete = !stopped
manifest.legacyRun.finishedAt = new Date().toISOString()
await save()
console.log(
  JSON.stringify({
    processed: count,
    acquired: manifest.items.filter((x) => x.status === 'acquired').length,
    remaining: manifest.items.filter((x) => x.status !== 'acquired').length,
  }),
)
