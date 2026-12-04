import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { extractLegacyPreview } from './legacy-preview.mjs'
import { evidenceRoot, rawDirectory } from './self-hosted-paths.mjs'
import { atomicJson } from './atomic-json.mjs'

const file = path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_ACQUISITION.json')
const manifest = JSON.parse(await readFile(file, 'utf8'))
const corrections = []
for (const item of manifest.items) {
  if (item.status === 'acquired' && item.publicEditorImport?.status === 'acquired') {
    const capture = JSON.parse(
      await readFile(path.join(rawDirectory, item.slug, 'public-editor/capture.json'), 'utf8'),
    )
    item.previousAcquisition = {
      ...item.previousAcquisition,
      ...(item.sourceDocument ? { sourceDocument: item.sourceDocument } : {}),
      ...(item.sourceAudit ? { sourceAudit: item.sourceAudit } : {}),
      ...(item.legacyAttempt ? { legacyAttempt: item.legacyAttempt } : {}),
    }
    delete item.sourceDocument
    delete item.sourceAudit
    delete item.legacyAttempt
    for (const file of item.files) {
      const source = capture.files.find(
        (entry) => path.posix.join(entry.path, entry.name) === file.path,
      )
      if (!source) throw new Error('PUBLIC_SOURCE_FILE_MISSING')
      Object.assign(file, {
        sourceUrlPurpose: 'preview-resolution-base',
        retrievalMethod: capture.method,
        retrievalUrl: capture.sourceUrl,
        clientFileId: source.cpid,
        clientSha256: source.sha256,
      })
    }
    item.normalizationVersion = item.files.some(
      (file) => file.path === '/index.html' && file.sha256 !== file.clientSha256,
    )
      ? 'public-editor-files-opaque-memory-storage-v1'
      : 'public-editor-files-v1'
    await atomicJson(path.join(rawDirectory, item.slug, 'source.json'), item)
    continue
  }
  if (item.status === 'acquired' && item.legacyCompiled) {
    try {
      const normalized = extractLegacyPreview(
        await readFile(path.join(rawDirectory, item.slug, 'source-document.html'), 'utf8'),
        new URL(item.referenceUrl).pathname.split('/').at(-1),
        item.referenceUrl,
      )
      item.sourceDocument.requestedUrl ??= item.sourceDocument.url
      item.sourceDocument.url = item.referenceUrl
      item.files[0].sourceUrl = item.referenceUrl
      const sha256 = createHash('sha256').update(normalized.html).digest('hex')
      if (sha256 !== item.files[0].sha256) {
        item.normalizationVersion = normalized.normalizationVersion
        item.files[0].sha256 = sha256
        item.files[0].bytes = Buffer.byteLength(normalized.html)
        item.totalBytes = item.files[0].bytes
        await writeFile(path.join(rawDirectory, item.slug, 'files/index.html'), normalized.html)
        await writeFile(
          path.join(rawDirectory, item.slug, 'source.json'),
          JSON.stringify(item, null, 2) + '\n',
        )
        corrections.push({ slug: item.slug, normalizationVersion: item.normalizationVersion })
      }
    } catch (error) {
      item.status = 'failed'
      item.failureCode = error.message
      item.legacyAttempt.result = 'failed'
      item.legacyAttempt.failureCode = error.message
      item.sourceAudit = {
        checkedAt: new Date().toISOString(),
        result: 'rejected',
        failureCode: error.message,
      }
      await writeFile(
        path.join(rawDirectory, item.slug, 'source.json'),
        JSON.stringify(item, null, 2) + '\n',
      )
      corrections.push({ slug: item.slug, failureCode: error.message })
    }
  } else if (item.status === 'blocked' && item.legacyAttempt?.result === 'failed') {
    item.status = 'failed'
    item.failureCode = item.legacyAttempt.failureCode
    corrections.push({ slug: item.slug, failureCode: item.failureCode })
  }
}
manifest.acquisitionAudit = { checkedAt: new Date().toISOString(), corrections }
await atomicJson(file, manifest)
console.log(
  JSON.stringify({
    corrections: corrections.length,
    states: manifest.items.reduce(
      (counts, item) => ((counts[item.status] = (counts[item.status] ?? 0) + 1), counts),
      {},
    ),
  }),
)
