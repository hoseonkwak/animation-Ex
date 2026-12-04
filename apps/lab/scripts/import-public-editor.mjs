import { buildEditorFiles, unresolvedEditorImports } from './public-editor-build.mjs'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { evidenceRoot, rawDirectory } from './self-hosted-paths.mjs'
import { storageGuard } from './legacy-preview.mjs'
import { prepareSnapshotDependencies } from './raw-pilot.mjs'
import { atomicJson } from './atomic-json.mjs'

const digest = (value) => createHash('sha256').update(value).digest('hex')
const file = path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_ACQUISITION.json')
const manifest = JSON.parse(await readFile(file, 'utf8'))
let imported = 0
for (const item of manifest.items) {
  const directory = path.join(rawDirectory, item.slug)
  let captureBytes
  let compiled = false
  try {
    captureBytes = await readFile(path.join(directory, 'public-editor/compiled.json'))
    compiled = true
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    if (item.status === 'acquired') continue
    try {
      captureBytes = await readFile(path.join(directory, 'public-editor/capture.json'))
    } catch (error) {
      if (error.code === 'ENOENT') continue
      throw error
    }
  }
  if (
    compiled &&
    item.status === 'acquired' &&
    item.publicEditorImport?.status === 'acquired' &&
    item.publicEditorImport.captureSha256 === digest(captureBytes)
  )
    continue
  const capture = JSON.parse(captureBytes)
  if (
    capture.slug !== item.slug ||
    capture.method !==
      (compiled ? 'public-editor-webmcp-read-build' : 'public-editor-webmcp-read-files') ||
    (compiled && !capture.files.every((entry) => entry.__typename === 'PenVersionDistFile'))
  )
    throw new Error('INVALID_PUBLIC_CAPTURE')
  if (!item.source) {
    const response = await fetch(
      'https://kwak-motion-lab-production.kwak-motion-lab.workers.dev/api/v1/examples/' + item.slug,
      { signal: AbortSignal.timeout(20000) },
    )
    if (!response.ok) throw new Error('PUBLIC_SOURCE_METADATA_UNAVAILABLE: ' + item.slug)
    item.source = (await response.json()).data.source
  }
  if (item.source.licenseCode !== 'MIT') throw new Error('PUBLIC_SOURCE_LICENSE_REQUIRES_REVIEW')
  const expected = new URL(item.source.canonicalUrl).pathname.split('/').at(-1)
  if (![capture.penInfo.cpid, capture.penInfo.id].includes(expected))
    throw new Error('PUBLIC_CAPTURE_IDENTITY_MISMATCH')
  let builtFiles
  let unresolvedImports
  try {
    builtFiles = buildEditorFiles(capture.files)
    unresolvedImports = unresolvedEditorImports(builtFiles)
  } catch (error) {
    item.failureCode = 'PUBLIC_EDITOR_BUILD_REQUIRED'
    item.publicEditorImport = {
      checkedAt: new Date().toISOString(),
      status: 'build-required',
      failureCode: error.message,
      captureSha256: digest(captureBytes),
    }
    continue
  }
  const sourceFiles = builtFiles.filter((entry) => /\.(html|css|m?js|svg)$/.test(entry.name))
  const hasIndex = sourceFiles.some((entry) => entry.path === '/' && entry.name === 'index.html')
  let unsupported = builtFiles.some((entry) => /\.(scss|sass|pug|jsx|tsx|ts)$/.test(entry.name))
  for (const entry of sourceFiles) {
    if (
      digest(entry.content) !== entry.sha256 ||
      (entry.contentHash && entry.contentHash !== entry.sha256)
    )
      throw new Error('PUBLIC_FILE_HASH_MISMATCH')
  }
  if (unresolvedImports.length) unsupported = true
  if (unsupported || !hasIndex) {
    item.failureCode = 'PUBLIC_EDITOR_BUILD_REQUIRED'
    item.publicEditorImport = {
      checkedAt: new Date().toISOString(),
      status: 'build-required',
      unresolvedImports,
      captureSha256: digest(captureBytes),
    }
    continue
  }
  const needsStorage = sourceFiles.some((entry) =>
    /\b(?:localStorage|sessionStorage)\b/.test(entry.content),
  )
  const files = []
  const rawOrigin = 'https://' + capture.penInfo.cpid + '.codepen.dev'
  for (const entry of sourceFiles) {
    const filePath = path.posix.join(entry.path, entry.name)
    const target = path.resolve(directory, 'files', '.' + filePath)
    if (!target.startsWith(path.resolve(directory, 'files') + path.sep))
      throw new Error('INVALID_PUBLIC_PATH')
    let content = entry.content
    if (filePath === '/index.html' && needsStorage)
      content = content.replace(/<head([^>]*)>/i, `$&<script>${storageGuard}</script>`)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, content)
    files.push({
      path: filePath,
      sourceUrl: rawOrigin + filePath,
      sourceUrlPurpose: 'preview-resolution-base',
      retrievalMethod: capture.method,
      retrievalUrl: capture.sourceUrl,
      clientFileId: entry.cpid,
      clientSha256: entry.clientSha256 ?? entry.sha256,
      ...(entry.buildMethod ? { buildMethod: entry.buildMethod } : {}),
      sha256: digest(content),
      bytes: Buffer.byteLength(content),
    })
  }
  item.previousAcquisition = {
    status: item.status,
    failureCode: item.failureCode,
    sourceDocument: item.sourceDocument,
    sourceAudit: item.sourceAudit,
    legacyAttempt: item.legacyAttempt,
    ...(compiled && item.publicEditorImport
      ? { publicEditorImport: item.publicEditorImport, files: item.files }
      : {}),
  }
  Object.assign(item, {
    status: 'acquired',
    legacyCompiled: false,
    rawOrigin,
    files,
    externalOrigins: [],
    totalBytes: files.reduce((sum, entry) => sum + entry.bytes, 0),
    referenceUrl: capture.sourceUrl,
    referenceUnavailable: 'PUBLIC_EDITOR_ONLY',
    referenceFrame: null,
    publicEditorImport: {
      checkedAt: new Date().toISOString(),
      status: 'acquired',
      method: capture.method,
      captureSha256: digest(captureBytes),
      files: capture.files.map((entry) => ({
        name: entry.name,
        path: entry.path,
        sha256: entry.sha256,
      })),
    },
  })
  delete item.failureCode
  delete item.sourceDocument
  delete item.sourceAudit
  delete item.legacyAttempt
  item.normalizationVersion = needsStorage
    ? 'public-editor-files-opaque-memory-storage-v1'
    : 'public-editor-files-v1'
  delete item.codepenAssets
  delete item.stylesheets
  await prepareSnapshotDependencies([item])
  await atomicJson(path.join(directory, 'source.json'), item)
  imported++
}
await atomicJson(file, manifest)
console.log('Public editor imports:', imported)
