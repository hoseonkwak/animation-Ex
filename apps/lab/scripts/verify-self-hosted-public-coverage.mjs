/* global fetch, AbortSignal, structuredClone */
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import console from 'node:console'
import { setTimeout as delay } from 'node:timers/promises'
import { runtimeDocumentPath } from '../src/shared/internalPreviewDocument.ts'

const origin = 'https://kwak-motion-lab-production.kwak-motion-lab.workers.dev'
const appRoot = path.resolve(import.meta.dirname, '..')
const repositoryRoot = path.resolve(appRoot, '../..')
const validator = 'production-catalog-api-entry-html-coverage-v1'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const expectedTotal = 3009
const concurrency = 4
const commit = process.env.COVERAGE_COMMIT ?? ''
const ciUrl = process.env.COVERAGE_CI_URL ?? ''
const output = process.env.COVERAGE_OUTPUT
  ? path.resolve(process.env.COVERAGE_OUTPUT)
  : path.join(appRoot, '.wrangler/self-hosted-public-coverage.json')
const inputPaths = {
  internalCatalog: path.join(appRoot, 'server/internalPreviewCatalog.json'),
  reconstructedCatalog: path.join(appRoot, 'server/reconstructedPreviewCatalog.json'),
  internalRelease: path.join(repositoryRoot, 'docs/evidence/SELF_HOSTED_CATALOG_RELEASE.json'),
  reconstructedRelease: path.join(
    repositoryRoot,
    'docs/evidence/SELF_HOSTED_RECONSTRUCTION_RELEASE.json',
  ),
}
const report = {
  schemaVersion: 1,
  validator,
  complete: false,
  startedAt: new Date().toISOString(),
  checkedAt: null,
  commit,
  ciUrl,
  origin,
  scope:
    'Read-only public API identity and entry HTML bytes/CSP coverage. This is not a browser execution or all-behavior verification.',
  concurrency,
  retryPolicy: {
    maximumAttempts: 3,
    retryOnly: ['timeout', 'HTTP 5xx'],
    forbiddenRetryStatuses: [403, 429],
  },
  expectedTotal,
  inputs: {},
  catalogSha256: null,
  releaseSha256: null,
  scriptSha256: null,
  localUnion: null,
  initialPublicListing: null,
  finalPublicListing: null,
  resumedPassedItems: 0,
  items: [],
  failures: [],
}
let stoppedByOriginDenial = null
let checkpointConflict = false
let writeTail = Promise.resolve()

function errorDetails(error) {
  return {
    name: error.name,
    message: error.message,
    ...(error.status ? { status: error.status } : {}),
    ...(error.url ? { url: error.url } : {}),
    ...(error.cause?.code ? { causeCode: error.cause.code } : {}),
  }
}
function assert(condition, message) {
  if (!condition) throw new Error(message)
}
async function writeAtomic(destination, value) {
  await mkdir(path.dirname(destination), { recursive: true })
  const temporary = destination + '.tmp-' + process.pid
  await writeFile(temporary, JSON.stringify(value, null, 2) + '\n')
  await rename(temporary, destination)
}
function save() {
  report.checkedAt = new Date().toISOString()
  const serialized = structuredClone(report)
  writeTail = writeTail.then(() => writeAtomic(output, serialized))
  return writeTail
}
function isTimeout(error) {
  return (
    error.name === 'TimeoutError' ||
    error.name === 'AbortError' ||
    error.cause?.code === 'UND_ERR_CONNECT_TIMEOUT' ||
    error.cause?.code === 'UND_ERR_HEADERS_TIMEOUT' ||
    error.cause?.code === 'UND_ERR_BODY_TIMEOUT'
  )
}
async function readBytes(response, maximumBytes) {
  const reader = response.body?.getReader()
  if (!reader) return Buffer.alloc(0)
  const chunks = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maximumBytes) {
        await reader.cancel()
        throw new Error('RESPONSE_EXCEEDS_EXPECTED_AUDIT_SIZE')
      }
      chunks.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks, total)
}
async function get(url, maximumBytes = 4 * 1024 * 1024) {
  assert(new URL(url).origin === origin, 'PRODUCTION_ORIGIN_ONLY')
  const attempts = []
  for (let attempt = 1; attempt <= 3; attempt++) {
    if (stoppedByOriginDenial) throw new Error('ORIGIN_DENIAL_STOPPED_ALL_NEW_REQUESTS')
    try {
      const response = await fetch(url, {
        method: 'GET',
        redirect: 'manual',
        headers: { 'Cache-Control': 'no-cache' },
        signal: AbortSignal.timeout(30000),
      })
      attempts.push({ attempt, status: response.status, checkedAt: new Date().toISOString() })
      if (response.status === 403 || response.status === 429) {
        stoppedByOriginDenial = {
          status: response.status,
          url,
          checkedAt: new Date().toISOString(),
        }
        await response.body?.cancel()
        throw Object.assign(new Error('PRODUCTION_ORIGIN_DENIED_NO_RETRY'), {
          status: response.status,
          url,
        })
      }
      if (response.status >= 500 && response.status <= 599) {
        await response.body?.cancel()
        if (attempt < 3) {
          await delay(attempt * 1000)
          continue
        }
        throw Object.assign(new Error('HTTP_5XX_ATTEMPTS_EXHAUSTED'), {
          status: response.status,
          url,
        })
      }
      if (response.status !== 200) {
        await response.body?.cancel()
        throw Object.assign(new Error('UNEXPECTED_HTTP_STATUS_NO_RETRY'), {
          status: response.status,
          url,
        })
      }
      assert(response.url === url, 'RESPONSE_URL_CHANGED')
      const bytes = await readBytes(response, maximumBytes)
      return { response, bytes, attempts }
    } catch (error) {
      if (isTimeout(error)) {
        attempts.push({
          attempt,
          timeout: errorDetails(error),
          checkedAt: new Date().toISOString(),
        })
        if (attempt < 3) {
          await delay(attempt * 1000)
          continue
        }
      }
      error.attempts = attempts
      throw error
    }
  }
  throw new Error('UNREACHABLE_RETRY_STATE')
}
async function jsonGet(url) {
  const result = await get(url)
  assert(
    /application\/json/i.test(result.response.headers.get('content-type') ?? ''),
    'API_CONTENT_TYPE_NOT_JSON',
  )
  const parsed = JSON.parse(result.bytes.toString('utf8'))
  assert(parsed && typeof parsed === 'object' && parsed.data, 'API_SUCCESS_ENVELOPE_MISSING')
  return { ...result, data: parsed.data }
}
function sameSet(a, b) {
  return a.size === b.size && [...a].every((value) => b.has(value))
}
function assertSandbox(csp) {
  const directives = csp
    .split(';')
    .map((value) => value.trim())
    .filter(Boolean)
  const sandboxes = directives.filter((value) => /^sandbox(?:\s|$)/i.test(value))
  assert(
    sandboxes.length === 1 && sandboxes[0] === 'sandbox allow-scripts',
    'RUNTIME_CSP_SANDBOX_MUST_BE_EXACT_ALLOW_SCRIPTS',
  )
}
async function enumeratePublic(expected) {
  const rows = new Map(),
    pages = [],
    cursors = new Set()
  let cursor = null
  do {
    const url = new URL('/api/v1/examples', origin)
    url.searchParams.set('limit', '24')
    url.searchParams.set('sort', 'latest')
    if (cursor) url.searchParams.set('cursor', cursor)
    const result = await jsonGet(url.href)
    assert(
      Array.isArray(result.data.items) && result.data.items.length <= 24,
      'PUBLIC_LIST_PAGE_SHAPE_INVALID',
    )
    for (const item of result.data.items) {
      assert(
        typeof item.slug === 'string' && !rows.has(item.slug),
        'PUBLIC_LIST_DUPLICATE_SLUG: ' + item.slug,
      )
      rows.set(item.slug, {
        slug: item.slug,
        previewKind: item.preview?.kind,
        version: item.preview?.version,
        runtimeUrl: item.preview?.runtimeUrl,
      })
    }
    pages.push({
      page: pages.length + 1,
      count: result.data.items.length,
      responseSha256: sha(result.bytes),
      attempts: result.attempts,
    })
    assert(
      result.data.nextCursor === null || typeof result.data.nextCursor === 'string',
      'PUBLIC_LIST_CURSOR_INVALID',
    )
    cursor = result.data.nextCursor
    if (cursor !== null) {
      assert(cursor.length > 0 && !cursors.has(cursor), 'PUBLIC_LIST_CURSOR_LOOP')
      cursors.add(cursor)
      assert(
        pages.length < Math.ceil(expectedTotal / 24) + 100,
        'PUBLIC_LIST_PAGINATION_BOUND_EXCEEDED',
      )
    }
  } while (cursor !== null)
  const slugs = [...rows.keys()].sort(),
    expectedSlugs = new Set(expected.keys())
  return {
    checkedAt: new Date().toISOString(),
    total: rows.size,
    pages,
    slugSetSha256: sha(JSON.stringify(slugs)),
    extraPublicSlugs: slugs.filter((slug) => !expectedSlugs.has(slug)),
    missingPublicSlugs: [...expectedSlugs].filter((slug) => !rows.has(slug)),
    items: slugs.map((slug) => rows.get(slug)),
  }
}
function assertPublicListing(listing, expected) {
  assert(
    listing.extraPublicSlugs.length === 0 &&
      listing.missingPublicSlugs.length === 0 &&
      listing.total === expectedTotal,
    'PUBLIC_ENTRY_SET_MISMATCH: ' +
      JSON.stringify({
        total: listing.total,
        expected: expectedTotal,
        extra: listing.extraPublicSlugs,
        missing: listing.missingPublicSlugs,
      }),
  )
  for (const row of listing.items) {
    const item = expected.get(row.slug)
    assert(
      row.previewKind === 'internal' &&
        row.version === item.version &&
        row.runtimeUrl === item.runtimePath,
      'PUBLIC_LIST_PREVIEW_MISMATCH: ' + row.slug,
    )
  }
}
function validCheckpointItem(row, expected) {
  return (
    row?.passed === true &&
    row.version === expected.version &&
    row.canonicalUrl === expected.canonicalUrl &&
    row.runtimeUrl === expected.runtimePath &&
    row.api?.status === 200 &&
    row.api.previewKind === 'internal' &&
    row.api.canonicalUrl === expected.canonicalUrl &&
    row.api.version === expected.version &&
    row.api.runtimeUrl === expected.runtimePath &&
    row.html?.status === 200 &&
    row.html.sha256 === expected.entry.sha256 &&
    row.html.bytes === expected.entry.bytes &&
    row.html.cspSandbox === 'allow-scripts' &&
    row.releaseArtifactSha256 === expected.releaseArtifactSha256 &&
    (expected.reconstructed
      ? row.api.reconstruction?.label === '재구성 예제' &&
        row.api.reconstruction.referenceStatus === 'not-verified' &&
        row.api.reconstruction.kind === expected.reconstruction.kind &&
        row.api.reconstruction.notice === expected.reconstruction.notice
      : !row.api.reconstruction)
  )
}
async function checkItem(slug, item) {
  const detail = await jsonGet(origin + '/api/v1/examples/' + encodeURIComponent(slug))
  assert(detail.data.slug === slug, 'DETAIL_SLUG_MISMATCH')
  assert(detail.data.source?.canonicalUrl === item.canonicalUrl, 'DETAIL_CANONICAL_MISMATCH')
  assert(detail.data.preview?.kind === 'internal', 'DETAIL_PREVIEW_NOT_INTERNAL')
  assert(
    detail.data.preview.version === item.version &&
      detail.data.preview.runtimeUrl === item.runtimePath,
    'DETAIL_RUNTIME_VERSION_OR_PATH_MISMATCH',
  )
  const reconstruction = detail.data.preview.reconstruction
  if (item.reconstructed) {
    assert(
      reconstruction?.label === '재구성 예제' &&
        reconstruction.referenceStatus === 'not-verified' &&
        reconstruction.kind === item.reconstruction.kind &&
        reconstruction.notice === item.reconstruction.notice,
      'DETAIL_RECONSTRUCTION_LABEL_OR_STATUS_MISMATCH',
    )
  } else assert(reconstruction === undefined, 'ORIGINAL_CATALOG_UNEXPECTED_RECONSTRUCTION_LABEL')
  const runtime = await get(
    origin + item.runtimePath,
    Math.max(item.entry.bytes + 1, 4 * 1024 * 1024),
  )
  const csp = runtime.response.headers.get('content-security-policy') ?? ''
  assertSandbox(csp)
  assert(
    /text\/html/i.test(runtime.response.headers.get('content-type') ?? ''),
    'RUNTIME_CONTENT_TYPE_NOT_HTML',
  )
  assert(
    runtime.bytes.length === item.entry.bytes && sha(runtime.bytes) === item.entry.sha256,
    'RUNTIME_ENTRY_RELEASE_HASH_MISMATCH',
  )
  return {
    slug,
    passed: true,
    checkedAt: new Date().toISOString(),
    version: item.version,
    canonicalUrl: item.canonicalUrl,
    reconstructed: item.reconstructed,
    runtimeUrl: item.runtimePath,
    entryDocument: item.entryDocument ?? 'index',
    releaseArtifactSha256: item.releaseArtifactSha256,
    api: {
      status: 200,
      responseSha256: sha(detail.bytes),
      previewKind: detail.data.preview.kind,
      version: detail.data.preview.version,
      runtimeUrl: detail.data.preview.runtimeUrl,
      canonicalUrl: detail.data.source.canonicalUrl,
      ...(reconstruction ? { reconstruction } : {}),
      attempts: detail.attempts,
    },
    html: {
      status: 200,
      path: item.runtimePath,
      releaseFile: '/index.html',
      bytes: runtime.bytes.length,
      sha256: sha(runtime.bytes),
      expectedSha256: item.entry.sha256,
      cspSandbox: 'allow-scripts',
      csp,
      contentType: runtime.response.headers.get('content-type'),
      attempts: runtime.attempts,
    },
  }
}
async function main() {
  report.scriptSha256 = sha(
    (await readFile(fileURLToPath(import.meta.url), 'utf8')).replaceAll('\r\n', '\n'),
  )
  assert(/^[a-f0-9]{40}$/i.test(commit), 'COVERAGE_COMMIT_FULL_SHA_REQUIRED')
  assert(
    /^https:\/\/github[.]com\/hoseonkwak\/animation-Ex\/actions\/runs\/\d+(?:\/attempts\/\d+)?\/?$/.test(
      ciUrl,
    ),
    'COVERAGE_CI_URL_REQUIRED',
  )
  const snapshots = {}
  for (const [name, filename] of Object.entries(inputPaths)) {
    const bytes = await readFile(filename)
    snapshots[name] = { bytes, data: JSON.parse(bytes.toString('utf8')) }
    report.inputs[name] = {
      path: path.relative(repositoryRoot, filename).replaceAll('\\', '/'),
      sha256: sha(bytes),
    }
  }
  report.catalogSha256 = sha(
    JSON.stringify(['internalCatalog', 'reconstructedCatalog'].map((name) => report.inputs[name])),
  )
  report.releaseSha256 = sha(
    JSON.stringify(['internalRelease', 'reconstructedRelease'].map((name) => report.inputs[name])),
  )
  const originals = snapshots.internalCatalog.data,
    reconstructions = snapshots.reconstructedCatalog.data
  const overlaps = Object.keys(originals).filter((slug) => Object.hasOwn(reconstructions, slug))
  report.localUnion = {
    internal: Object.keys(originals).length,
    reconstructed: Object.keys(reconstructions).length,
    total: Object.keys(originals).length + Object.keys(reconstructions).length,
    duplicateSlugs: overlaps,
    duplicateCanonicalUrls: [],
  }
  assert(overlaps.length === 0, 'LOCAL_CATALOG_DUPLICATE_SLUGS')
  assert(report.localUnion.total === expectedTotal, 'LOCAL_CATALOG_TOTAL_NOT_3009')
  assert(
    snapshots.internalRelease.data.complete === true &&
      snapshots.reconstructedRelease.data.complete === true,
    'LOCAL_RELEASE_NOT_COMPLETE',
  )
  const expected = new Map(),
    canonicals = new Map()
  for (const [reconstructed, catalog, release] of [
    [false, originals, snapshots.internalRelease.data],
    [true, reconstructions, snapshots.reconstructedRelease.data],
  ]) {
    for (const [slug, item] of Object.entries(catalog)) {
      assert(
        /^[a-z0-9-]+$/.test(slug) && /^[a-f0-9]{20}$/.test(item.version),
        'INVALID_LOCAL_SLUG_OR_VERSION',
      )
      assert(
        item.entryDocument === undefined || ['directory', 'index'].includes(item.entryDocument),
        'INVALID_LOCAL_ENTRY_DOCUMENT',
      )
      assert(
        typeof item.canonicalUrl === 'string' && item.canonicalUrl.length > 0,
        'LOCAL_CANONICAL_REQUIRED',
      )
      if (reconstructed)
        assert(
          typeof item.reconstruction?.notice === 'string' &&
            item.reconstruction.notice.trim().length > 0,
          'LOCAL_RECONSTRUCTION_NOTICE_REQUIRED: ' + slug,
        )
      if (canonicals.has(item.canonicalUrl))
        report.localUnion.duplicateCanonicalUrls.push({
          canonicalUrl: item.canonicalUrl,
          slugs: [canonicals.get(item.canonicalUrl), slug],
        })
      canonicals.set(item.canonicalUrl, slug)
      const decisions = release.items.filter(
        (row) => row.slug === slug && row.version === item.version,
      )
      assert(decisions.length === 1, 'EXACT_RELEASE_DECISION_REQUIRED: ' + slug)
      const decision = decisions[0],
        entries = decision.files?.filter((file) => file.path === '/index.html')
      assert(
        entries?.length === 1 &&
          /^[a-f0-9]{64}$/.test(entries[0].sha256) &&
          Number.isSafeInteger(entries[0].bytes) &&
          entries[0].bytes > 0,
        'RELEASE_ENTRY_FILE_REQUIRED: ' + slug,
      )
      assert(
        sha(JSON.stringify(decision.files)) === decision.artifactSha256,
        'RELEASE_ARTIFACT_HASH_MISMATCH: ' + slug,
      )
      assert(
        Array.isArray(item.files) &&
          sameSet(new Set(item.files), new Set(decision.files.map((file) => file.path))),
        'CATALOG_RELEASE_FILE_SET_MISMATCH: ' + slug,
      )
      if (reconstructed)
        assert(
          item.reconstruction?.label === '재구성 예제' &&
            item.reconstruction.referenceStatus === 'not-verified',
          'LOCAL_RECONSTRUCTION_LABEL_REQUIRED: ' + slug,
        )
      expected.set(slug, {
        ...item,
        reconstructed,
        entry: entries[0],
        releaseArtifactSha256: decision.artifactSha256,
        runtimePath: runtimeDocumentPath(slug, item.version, item.entryDocument),
      })
    }
  }
  assert(
    report.localUnion.duplicateCanonicalUrls.length === 0,
    'LOCAL_CATALOG_DUPLICATE_CANONICALS',
  )
  const completed = new Map()
  try {
    const checkpoint = JSON.parse(await readFile(output, 'utf8'))
    if (
      checkpoint.schemaVersion !== report.schemaVersion ||
      checkpoint.validator !== validator ||
      checkpoint.commit !== commit ||
      checkpoint.catalogSha256 !== report.catalogSha256 ||
      checkpoint.releaseSha256 !== report.releaseSha256 ||
      checkpoint.scriptSha256 !== report.scriptSha256 ||
      checkpoint.origin !== origin
    ) {
      checkpointConflict = true
      throw new Error(
        'CHECKPOINT_IDENTITY_MISMATCH_CHOOSE_NEW_OUTPUT; previous checkpoint preserved',
      )
    }
    if (checkpoint.stoppedByOriginDenial) stoppedByOriginDenial = checkpoint.stoppedByOriginDenial
    assert(
      !checkpoint.stoppedByOriginDenial,
      'PREVIOUS_403_OR_429_REQUIRES_REVIEW_NO_AUTOMATIC_RETRY',
    )
    assert(Array.isArray(checkpoint.items), 'CHECKPOINT_ITEMS_INVALID')
    for (const row of checkpoint.items) {
      assert(
        expected.has(row.slug) &&
          !completed.has(row.slug) &&
          validCheckpointItem(row, expected.get(row.slug)),
        'CHECKPOINT_ITEM_IDENTITY_OR_RESULT_INVALID',
      )
      completed.set(row.slug, row)
    }
    report.resumedPassedItems = completed.size
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  report.items = [...completed.values()]
  report.initialPublicListing = await enumeratePublic(expected)
  await save()
  assertPublicListing(report.initialPublicListing, expected)
  const pending = [...expected.entries()].filter(([slug]) => !completed.has(slug))
  let cursor = 0
  let lastPersistedCount = completed.size
  async function worker() {
    while (cursor < pending.length && !stoppedByOriginDenial) {
      const [slug, item] = pending[cursor++]
      try {
        completed.set(slug, await checkItem(slug, item))
      } catch (error) {
        report.failures.push({
          slug,
          version: item.version,
          error: errorDetails(error),
          attempts: error.attempts ?? [],
        })
      }
      report.items = [...completed.values()].sort((a, b) => a.slug.localeCompare(b.slug))
      if (stoppedByOriginDenial) report.stoppedByOriginDenial = stoppedByOriginDenial
      const finished = completed.size + report.failures.length
      if (finished - lastPersistedCount >= 50 || report.failures.length || stoppedByOriginDenial) {
        lastPersistedCount = finished
        await save()
        console.log(
          JSON.stringify({
            complete: false,
            checked: completed.size,
            failed: report.failures.length,
            total: expectedTotal,
            checkpoint: output,
          }),
        )
      }
    }
  }
  const workers = await Promise.allSettled(Array.from({ length: concurrency }, worker))
  for (const result of workers)
    if (result.status === 'rejected')
      report.failures.push({ phase: 'worker', error: errorDetails(result.reason) })
  assert(
    report.failures.length === 0 && completed.size === expectedTotal && !stoppedByOriginDenial,
    'PUBLIC_COVERAGE_ITEMS_FAILED_OR_INCOMPLETE',
  )
  report.finalPublicListing = await enumeratePublic(expected)
  assertPublicListing(report.finalPublicListing, expected)
  assert(
    report.initialPublicListing.slugSetSha256 === report.finalPublicListing.slugSetSha256,
    'PUBLIC_ENTRY_SET_CHANGED_DURING_AUDIT',
  )
  for (const [name, filename] of Object.entries(inputPaths))
    assert(
      sha(await readFile(filename)) === report.inputs[name].sha256,
      'LOCAL_INPUT_CHANGED_DURING_AUDIT: ' + name,
    )
  report.publicCanonicalComparison = {
    checked: completed.size,
    exactMatches: completed.size,
    source:
      'Each fresh/detail or identity-bound checkpoint response; list API has no canonical field.',
  }
  report.passed = completed.size
  report.complete = true
  await save()
  console.log(
    JSON.stringify({
      complete: true,
      passed: report.passed,
      commit,
      catalogSha256: report.catalogSha256,
      output,
      scope: report.scope,
    }),
  )
}

try {
  await main()
} catch (error) {
  report.complete = false
  report.failure = errorDetails(error)
  report.failureAttempts = error.attempts ?? []
  if (stoppedByOriginDenial) report.stoppedByOriginDenial = stoppedByOriginDenial
  await writeTail.catch(() => {})
  const failureOutput = checkpointConflict
    ? output + '.checkpoint-conflict-' + Date.now() + '.json'
    : output
  await writeAtomic(failureOutput, { ...report, checkedAt: new Date().toISOString() })
  console.error(
    JSON.stringify({
      complete: false,
      output: failureOutput,
      failure: report.failure,
      failedItems: report.failures.length,
      passedItems: report.items.length,
      scope: report.scope,
    }),
  )
  throw error
}
