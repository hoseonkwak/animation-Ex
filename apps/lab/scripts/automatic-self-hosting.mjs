/* global fetch, structuredClone */
import { readFile, writeFile, mkdir, lstat, realpath, rename } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { createHash, randomUUID } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import process from 'node:process'
import console from 'node:console'
import { setTimeout as retryDelay } from 'node:timers/promises'
import { PNG } from 'pngjs'
import { format, resolveConfig } from 'prettier'
import {
  resolveAutomaticProfileForProof,
  automaticProfileProofBinding,
} from './automatic-interaction-profile-registry.mjs'
import { sendSignedJson } from '../ingestion/client.ts'
const repositoryRoot = path.resolve(import.meta.dirname, '../../..')
const appRelative = 'apps/lab',
  catalogRelative = appRelative + '/server/automatedPreviewCatalog.json',
  reportRelative = appRelative + '/.wrangler/automatic-self-hosting/report.json'
const apiPrefix = '/api/v1/ingestion/self-hosting',
  repository = 'hoseonkwak/animation-Ex',
  production = 'https://kwak-motion-lab-production.kwak-motion-lab.workers.dev'
const hash = (b) => createHash('sha256').update(b).digest('hex'),
  hex64 = /^[a-f0-9]{64}$/,
  hex40 = /^[a-f0-9]{40}$/,
  hex20 = /^[a-f0-9]{20}$/
const assert = (ok, code) => {
  if (!ok) throw Object.assign(new Error(code), { code })
}
const safeCode = (error) =>
  typeof error?.code === 'string' && /^[A-Z][A-Z0-9_]{1,79}$/.test(error.code)
    ? error.code
    : 'AUTOMATIC_SELF_HOSTING_FAILED'
// /ready is a read-only signed POST. Never retry claim/report/publish mutations,
// authentication/rate-limit responses, or third-party source acquisition here.
export async function queryReadyWithRetry(api, { retryWait = retryDelay, trace = {} } = {}) {
  trace.attempts = 0
  trace.failures = []
  for (let attempt = 0; attempt < 3; attempt++) {
    trace.attempts++
    try {
      return await api('/ready', { limit: 50 })
    } catch (error) {
      const network =
          (error instanceof TypeError && error.message === 'fetch failed') ||
          [
            'ECONNRESET',
            'ECONNREFUSED',
            'ENOTFOUND',
            'EAI_AGAIN',
            'ETIMEDOUT',
            'UND_ERR_CONNECT_TIMEOUT',
            'UND_ERR_SOCKET',
          ].includes(error.code),
        timeout = ['TimeoutError', 'AbortError'].includes(error.name),
        originalCode = safeCode(error),
        code = network
          ? 'INGESTION_NETWORK_FAILED'
          : timeout
            ? 'INGESTION_TIMEOUT'
            : originalCode === 'AUTOMATIC_SELF_HOSTING_FAILED'
              ? 'READY_QUERY_FAILED'
              : originalCode,
        http5xx = Number.isInteger(error.status) && error.status >= 500 && error.status <= 599,
        protectedFailure =
          [401, 403, 429].includes(error.status) ||
          /UNAUTHORIZED|AUTHENTICATION|FORBIDDEN|SIGNATURE|QUOTA|RATE_LIMIT|USAGE|BUDGET|INGESTION_HTTP_(?:401|403|429)/.test(
            code,
          ),
        retryable =
          !protectedFailure &&
          (network || timeout || http5xx || /^INGESTION_HTTP_5\d\d$/.test(code)),
        cause = error.cause?.code ?? error.code
      trace.failures.push({
        attempt: attempt + 1,
        code,
        ...(Number.isInteger(error.status) && error.status >= 100 && error.status <= 599
          ? { status: error.status }
          : {}),
        ...([
          'ECONNRESET',
          'ECONNREFUSED',
          'ENOTFOUND',
          'EAI_AGAIN',
          'ETIMEDOUT',
          'UND_ERR_CONNECT_TIMEOUT',
          'UND_ERR_SOCKET',
        ].includes(cause)
          ? { transportCode: cause }
          : {}),
      })
      if (!retryable || attempt === 2) throw Object.assign(new Error(code), { code })
      await retryWait(attempt === 0 ? 5000 : 20000)
    }
  }
}
async function readReady(d, report) {
  const trace = {}
  ;(report.readyQueries ??= []).push(trace)
  return queryReadyWithRetry(d.api, { retryWait: d.retryWait ?? retryDelay, trace })
}
const identityPath = (p) =>
  process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p)
function publicTarget(t) {
  return {
    candidateId: t.candidateId,
    entryId: t.entryId,
    slug: t.slug,
    title: t.title,
    canonicalUrl: t.canonicalUrl,
    creatorName: t.creatorName,
    licenseCode: t.licenseCode,
    candidateVersion: t.candidateVersion,
    alreadyPublished: t.alreadyPublished,
  }
}
function knownSecrets(env, targets = []) {
  return [env.INGESTION_HMAC_SECRET, env.GITHUB_TOKEN, ...targets.map((t) => t.leaseToken)].filter(
    (v) => typeof v === 'string' && v.length > 0,
  )
}
function noSecrets(bytes, secrets) {
  for (const secret of secrets)
    assert(!Buffer.from(bytes).includes(Buffer.from(secret)), 'SECRET_IN_PUBLIC_OUTPUT')
}
function localRelative(input) {
  assert(
    typeof input === 'string' &&
      input.length > 0 &&
      !path.isAbsolute(input) &&
      !input.includes('\\') &&
      !input.includes('\0') &&
      !input.split('/').some((s) => s === '.' || s === '..' || s.toLowerCase() === '.git' || !s),
    'INVALID_PUBLIC_RELATIVE_PATH',
  )
  return input
}
function filePath(input) {
  assert(
    typeof input === 'string' &&
      /^\/[A-Za-z0-9_@./-]+$/.test(input) &&
      !input.includes('//') &&
      !input.split('/').some((s) => s === '.' || s === '..' || s.toLowerCase() === '.git'),
    'INVALID_ARTIFACT_FILE_PATH',
  )
  return input
}
async function contained(root, filename) {
  const base = await realpath(root),
    resolved = await realpath(filename)
  assert(
    identityPath(resolved).startsWith(identityPath(base) + path.sep),
    'FILE_OUTSIDE_EXPECTED_DIRECTORY',
  )
  assert((await lstat(filename)).isFile(), 'REGULAR_FILE_REQUIRED')
  return readFile(filename)
}
async function immutable(root, relative, bytes) {
  localRelative(relative)
  const dest = path.join(root, relative)
  await mkdir(path.dirname(dest), { recursive: true })
  const realRoot = identityPath(await realpath(root)),
    realParent = identityPath(await realpath(path.dirname(dest)))
  assert(
    realParent === realRoot || realParent.startsWith(realRoot + path.sep),
    'PUBLIC_PARENT_SYMLINK_ESCAPE',
  )
  try {
    const prior = await readFile(dest)
    assert(hash(prior) === hash(bytes), 'IMMUTABLE_PUBLIC_FILE_CONFLICT')
    assert(
      (await lstat(dest)).isFile() && !(await lstat(dest)).isSymbolicLink(),
      'PUBLIC_SYMLINK_FORBIDDEN',
    )
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
    await writeFile(dest, bytes, { flag: 'wx' })
  }
  return dest
}
async function atomic(filename, value) {
  await mkdir(path.dirname(filename), { recursive: true })
  const temp = filename + '.tmp-' + process.pid
  await writeFile(temp, JSON.stringify(value, null, 2) + '\n')
  await rename(temp, filename)
}
export function parseAutomaticArguments(argv) {
  const command = argv[0] === '--publish' ? 'publish' : argv[0]
  assert(['run', 'publish', 'bootstrap'].includes(command), 'AUTOMATIC_COMMAND_REQUIRED')
  let limit = 20,
    push = false,
    file
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === '--limit') {
      assert(command === 'run' && argv[i + 1] !== undefined, 'INVALID_LIMIT')
      limit = Number(argv[++i])
    } else if (argv[i] === '--file') {
      assert(
        command === 'bootstrap' && argv[i + 1] !== undefined && !file,
        'BOOTSTRAP_FILE_REQUIRED',
      )
      file = argv[++i]
    } else if (argv[i] === '--push') {
      assert(command === 'run', 'PUBLISH_PUSH_FLAG_FORBIDDEN')
      push = true
    } else assert(false, 'UNKNOWN_AUTOMATIC_ARGUMENT')
  }
  assert(Number.isSafeInteger(limit) && limit >= 1 && limit <= 50, 'INVALID_LIMIT')
  if (command === 'bootstrap')
    assert(typeof file === 'string' && file.length > 0, 'BOOTSTRAP_FILE_REQUIRED')
  return { command, limit, push, ...(file ? { file } : {}) }
}
function officialHeadEnvelopeBinding(binding, source, reference, artifact) {
  const n = binding.normalization
  if (n?.policy === 'official-legacy-srcdoc-v1') {
    const identity = artifact.provenance.legacySourceIdentity
    return (
      binding.path === '/index.html' &&
      n.exactAuthorBytes === true &&
      hex64.test(binding.sha256) &&
      binding.expectedSha256 === source.sha256 &&
      binding.normalizedSha256 === source.sha256 &&
      n.actualSha256 === binding.sha256 &&
      n.normalizedActualSha256 === source.sha256 &&
      n.normalizedRawSha256 === source.sha256 &&
      identity?.compiledSha256 === source.sha256 &&
      n.identity?.compiledSha256 === source.sha256 &&
      n.identity?.resolvedCanonicalUrl === identity.resolvedCanonicalUrl &&
      n.identity?.requestedCanonicalUrl === artifact.canonicalUrl &&
      n.identity?.penId === identity.penId &&
      n.identity?.creatorSlug === identity.creatorSlug &&
      reference.referenceMode === 'official-legacy-result-srcdoc' &&
      reference.topLevel === true &&
      reference.legacyFrameSha256 === source.sha256
    )
  }
  if (
    binding.path !== '/index.html' ||
    !n ||
    ![
      'official-codepen-head-envelope-v1',
      'official-codepen-iframe-head-envelope-v1',
      'official-codepen-title-head-envelope-v1',
      'official-codepen-iframe-body-envelope-v1',
      'official-codepen-split-body-envelope-v1',
    ].includes(n.policy) ||
    !hex64.test(binding.sha256) ||
    binding.expectedSha256 !== source.sha256 ||
    binding.normalizedSha256 !== source.sha256 ||
    n.actualSha256 !== binding.sha256 ||
    n.normalizedActualSha256 !== source.sha256 ||
    n.normalizedRawSha256 !== source.sha256 ||
    n.exactAuthorBytes !== true
  )
    return false
  const split = n.policy === 'official-codepen-split-body-envelope-v1'
  const spans = split ? n.insertions : [n.insertion]
  if (
    !Array.isArray(spans) ||
    spans.length !== (split ? 2 : 1) ||
    (split && n.insertion !== undefined) ||
    (!split && n.insertions !== undefined)
  )
    return false
  for (const insertion of spans) {
    if (
      !insertion ||
      insertion.offsetUnit !== 'utf16-code-units' ||
      !Number.isSafeInteger(insertion.start) ||
      insertion.start < 0 ||
      !Number.isSafeInteger(insertion.end) ||
      insertion.end <= insertion.start ||
      !Number.isSafeInteger(insertion.bytes) ||
      insertion.bytes <= 0
    )
      return false
  }
  if (
    split &&
    (spans[0].end > spans[1].start ||
      !n.removedNodes?.every((x) => x.insertionIndex === (x.kind === 'codepen-helper' ? 1 : 0)))
  )
    return false
  const insertion = { bytes: spans.reduce((sum, s) => sum + s.bytes, 0) }
  const kinds = [
    'official-codepen-iframe-head-envelope-v1',
    'official-codepen-iframe-body-envelope-v1',
  ].includes(n.policy)
    ? { 'codepen-helper': 'script' }
    : {
        'codepen-helper': 'script',
        ...([
          'official-codepen-title-head-envelope-v1',
          'official-codepen-split-body-envelope-v1',
        ].includes(n.policy)
          ? { 'og-title': 'meta' }
          : {}),
        'og-description': 'meta',
        'og-image': 'meta',
        'twitter-card': 'meta',
        favicon: 'link',
      }
  if (
    !Array.isArray(n.removedNodes) ||
    n.removedNodes.length !== Object.keys(kinds).length ||
    new Set(n.removedNodes.map((x) => x.kind)).size !== Object.keys(kinds).length ||
    !n.removedNodes.every(
      (x) =>
        Object.hasOwn(kinds, x.kind) &&
        x.tagName === kinds[x.kind] &&
        hex64.test(x.sha256) &&
        Number.isSafeInteger(x.bytes) &&
        x.bytes > 0,
    ) ||
    n.removedNodes.reduce((sum, x) => sum + x.bytes, 0) > insertion.bytes
  )
    return false
  const sdk = n.sdk,
    helper = n.removedNodes.find((x) => x.kind === 'codepen-helper'),
    favicon = n.removedNodes.find((x) => x.kind === 'favicon')
  if (
    !sdk ||
    !/^https:\/\/helper\.codepen\.dev\/cpe\/helper\/[a-f0-9]{30}\/index\.js$/.test(sdk.url) ||
    sdk.status !== 200 ||
    !hex64.test(sdk.sha256) ||
    !Number.isSafeInteger(sdk.bytes) ||
    sdk.bytes <= 0 ||
    helper.resourceUrl !== sdk.url ||
    (!n.policy.includes('iframe-') &&
      favicon?.resourceUrl !== 'https://public.codepenassets.com/favicon/favicon.ico')
  )
    return false
  return (
    Array.isArray(reference.platformResponses) &&
    reference.platformResponses.filter(
      (x) =>
        x.kind === 'codepen-helper' &&
        x.url === sdk.url &&
        x.status === 200 &&
        x.sha256 === sdk.sha256 &&
        x.bytes === sdk.bytes,
    ).length === 1
  )
}
export function assertAutomaticProof(artifact, proof, target) {
  assert(
    artifact?.slug === target.slug &&
      hex20.test(artifact.version) &&
      artifact.canonicalUrl === target.canonicalUrl &&
      hex64.test(artifact.sourceSignature) &&
      artifact.origins?.length === 0 &&
      ['index', 'directory'].includes(artifact.entryDocument),
    'ARTIFACT_TARGET_IDENTITY_MISMATCH',
  )
  const p = artifact.provenance
  assert(
    p?.sourceKind === 'official-codepen-snapshot' &&
      p.sourceCodeCopied === true &&
      p.authoredReconstruction === false &&
      p.candidateId === target.candidateId &&
      p.candidateVersion === target.candidateVersion &&
      p.canonicalUrl === target.canonicalUrl,
    'ORIGINAL_SOURCE_PROVENANCE_REQUIRED',
  )
  assert(
    Array.isArray(artifact.files) &&
      artifact.files.length > 0 &&
      artifact.files.length <= 40 &&
      new Set(artifact.files.map((f) => filePath(f.path))).size === artifact.files.length &&
      artifact.files.some((f) => f.path === '/index.html'),
    'ARTIFACT_FILES_INVALID',
  )
  for (const f of artifact.files)
    assert(
      hex64.test(f.sha256) && Number.isSafeInteger(f.bytes) && f.bytes >= 0,
      'ARTIFACT_FILE_HASH_INVALID',
    )
  assert(hash(JSON.stringify(artifact.files)) === artifact.artifactSha256, 'ARTIFACT_SHA_MISMATCH')
  assert(
    Array.isArray(p.sourceFiles) &&
      p.sourceFiles.length > 0 &&
      new Set(p.sourceFiles.map((f) => filePath(f.path))).size === p.sourceFiles.length,
    'SOURCE_FILES_REQUIRED',
  )
  const source = [...p.sourceFiles].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  assert(
    hash(JSON.stringify(source.map(({ path, sha256 }) => ({ path, sha256 })))) ===
      artifact.sourceSignature,
    'SOURCE_SIGNATURE_MISMATCH',
  )
  const thirdParty = p.thirdPartySources ?? [],
    thirdLicenses = p.thirdPartyLicenses ?? []
  if (thirdParty.length) {
    assert(
      Array.isArray(thirdParty) &&
        Array.isArray(p.thirdPartyPackages) &&
        Array.isArray(thirdLicenses) &&
        hash(JSON.stringify(thirdParty)) === p.thirdPartySignature &&
        thirdParty.every((f, i) => i === 0 || thirdParty[i - 1].path < f.path),
      'THIRD_PARTY_SIGNATURE_MISMATCH',
    )
    assert(
      JSON.stringify(proof.sourceBinding?.thirdPartySources) === JSON.stringify(thirdParty) &&
        proof.sourceBinding.thirdPartySignature === p.thirdPartySignature &&
        JSON.stringify(proof.sourceBinding.thirdPartyPackages) ===
          JSON.stringify(p.thirdPartyPackages) &&
        JSON.stringify(proof.sourceBinding.thirdPartyLicenses) === JSON.stringify(thirdLicenses),
      'THIRD_PARTY_PROOF_BINDING_MISMATCH',
    )
  }
  const boundSources = [...source, ...thirdParty]
  const outputs = new Map(artifact.files.map((f) => [f.path, f])),
    transforms = new Map((p.fileTransforms ?? []).map((f) => [f.path, f]))
  for (const f of boundSources) {
    assert(
      hex64.test(f.sha256) &&
        transforms.get(f.path)?.sourceSha256 === f.sha256 &&
        transforms.get(f.path)?.transformedSha256 === outputs.get(f.path)?.sha256,
      'SOURCE_TRANSFORM_BINDING_MISMATCH',
    )
  }
  assert(
    artifact.files.every(
      (f) =>
        ['/LICENSE.txt', '/SOURCE_MANIFEST.json'].includes(f.path) ||
        thirdLicenses.some(
          (l) => l.path === f.path && l.sha256 === f.sha256 && l.bytes === f.bytes,
        ) ||
        transforms.has(f.path),
    ),
    'UNBOUND_AUTHORED_OR_TEMPLATE_FILE',
  )
  assert(
    proof?.validator === 'automatic-snapshot-original-comparison-v1' &&
      proof?.complete === true &&
      proof.slug === artifact.slug &&
      proof.version === artifact.version &&
      proof.sourceSignature === artifact.sourceSignature &&
      proof.artifactSha256 === artifact.artifactSha256 &&
      Array.isArray(proof.rows) &&
      proof.rows.length === 4,
    'PROOF_ARTIFACT_IDENTITY_MISMATCH',
  )
  const resolved = resolveAutomaticProfileForProof(artifact, proof.interactionProfile),
    hasProfile = proof.interactionProfile !== undefined || proof.displayKind !== undefined
  if (hasProfile) {
    const p = resolved?.profile
    assert(
      resolved?.status === 'available' &&
        proof.displayKind === (p.mode === 'static' ? 'static' : 'interactive') &&
        JSON.stringify(proof.interactionProfile) ===
          JSON.stringify(automaticProfileProofBinding(resolved)),
      'UNBOUND_NATIVE_OR_STATIC_PROFILE',
    )
  }
  const views = new Set()
  for (const row of proof.rows) {
    const key = row.width + 'x' + row.height + 'x' + row.run
    assert(
      ['1280x800x1', '1280x800x2', '390x844x1', '390x844x2'].includes(key) && !views.has(key),
      'PROOF_FRESH_VIEWPORT_RUNS_REQUIRED',
    )
    views.add(key)
    assert(
      row.slug === artifact.slug &&
        row.version === artifact.version &&
        row.sourceSignature === artifact.sourceSignature &&
        row.artifactSha256 === artifact.artifactSha256 &&
        row.passed === true &&
        row.originalComparison === 'passed' &&
        row.sandbox === 'allow-scripts' &&
        Array.isArray(row.errors) &&
        !row.errors.length &&
        Array.isArray(row.blockedRequests) &&
        !row.blockedRequests.length &&
        row.overflow === false &&
        (hasProfile || row.local?.automaticMotion === true),
      'ORIGINAL_COMPARISON_OR_RUNTIME_GATE_FAILED',
    )
    assert(
      row.local.samples?.length === 3 &&
        row.reference?.samples?.length === 3 &&
        row.comparisons?.length === 3,
      'PROOF_THREE_SAMPLES_REQUIRED',
    )
    for (let i = 0; i < 3; i++) {
      const comparison = row.comparisons[i]
      assert(
        Number.isFinite(comparison.fraction) &&
          comparison.fraction >= 0 &&
          comparison.fraction <= 0.05 &&
          comparison.localCaptureSha256 === row.local.samples[i].capture.sha256 &&
          comparison.referenceCaptureSha256 === row.reference.samples[i].capture.sha256,
        'ORIGINAL_VISUAL_COMPARISON_REQUIRED',
      )
    }
    if (hasProfile) {
      assert(
        row.displayKind === proof.displayKind &&
          JSON.stringify(row.interactionProfile) === JSON.stringify(proof.interactionProfile),
        'ROW_NATIVE_PROFILE_MISMATCH',
      )
      const expectedNames = resolved.handler.checkpointNames(proof.interactionProfile.id)
      for (const side of ['local', 'reference']) {
        const native = row[side].native
        assert(
          native?.status === 'observed' &&
            native.approvalBasis === false &&
            native.displayKind === proof.displayKind &&
            native.sourceSignature === artifact.sourceSignature &&
            native.canonicalUrl === artifact.canonicalUrl &&
            native.profileId === proof.interactionProfile.id &&
            (resolved.schemaVersion === 1
              ? native.policyId === undefined
              : native.policyId === resolved.policyId),
          'NATIVE_SEMANTIC_PROOF_REQUIRED',
        )
        resolved.handler.assertObservations(native.profileId, native.observations)
        if (proof.displayKind === 'static') {
          assert(
            native.observations[0]?.viewport?.width === row.width &&
              native.observations[0]?.viewport?.height === row.height,
            'STATIC_VIEWPORT_MISMATCH',
          )
          resolved.handler.assertStatic(artifact, native.observations[0])
        }
        assert(
          JSON.stringify(native.captures?.map((c) => c.name)) === JSON.stringify(expectedNames),
          'NATIVE_CHECKPOINT_SEQUENCE_MISMATCH',
        )
        for (const c of native.captures)
          assert(
            hex64.test(c.sha256) &&
              Number.isSafeInteger(c.bytes) &&
              c.bytes >= 33 &&
              typeof c.path === 'string',
            'NATIVE_CAPTURE_METADATA_INVALID',
          )
      }
      assert(row.nativeComparisons?.length === expectedNames.length, 'NATIVE_COMPARISON_MISSING')
      for (let i = 0; i < expectedNames.length; i++) {
        const c = row.nativeComparisons[i]
        assert(
          c.name === expectedNames[i] &&
            Number.isFinite(c.fraction) &&
            c.fraction >= 0 &&
            c.fraction <= 0.05 &&
            c.localCaptureSha256 === row.local.native.captures[i].sha256 &&
            c.referenceCaptureSha256 === row.reference.native.captures[i].sha256,
          'NATIVE_ORIGINAL_VISUAL_COMPARISON_REQUIRED',
        )
      }
      if (proof.displayKind === 'interactive')
        assert(
          row.nativeActivity?.some((c) => Number.isFinite(c.pixels) && c.pixels >= 32),
          'NATIVE_VISIBLE_CHANGE_REQUIRED',
        )
    } else
      assert(
        row.displayKind === undefined &&
          row.interactionProfile === undefined &&
          row.nativeComparisons === undefined &&
          row.local?.native === undefined &&
          row.reference?.native === undefined,
        'UNBOUND_NATIVE_OR_STATIC_PROFILE',
      )
    const bindings = row.reference.responseBindings
    assert(
      Array.isArray(bindings) &&
        bindings.some((b) => b.path === '/index.html') &&
        bindings.every((b) =>
          boundSources.some(
            (f) =>
              f.path === b.path &&
              (!thirdParty.some((t) => t.path === f.path) || b.url === new URL(f.url).href) &&
              b.status === 200 &&
              b.expectedSha256 === f.sha256 &&
              (b.normalization
                ? officialHeadEnvelopeBinding(b, f, row.reference, artifact)
                : b.normalizedSha256 === undefined && b.sha256 === f.sha256),
          ),
        ),
      'REFERENCE_RESPONSE_HASH_BINDINGS_REQUIRED',
    )
  }
  return true
}
async function verifyPackage(artifact, root, secrets, raw) {
  const realRoot = identityPath(await realpath(root)),
    realDirectory = identityPath(await realpath(artifact.directory))
  assert(realDirectory.startsWith(realRoot + path.sep), 'PACKAGE_DIRECTORY_OUTSIDE_RUN')
  for (const file of artifact.files) {
    const bytes = await contained(
      artifact.directory,
      path.join(artifact.directory, filePath(file.path).slice(1)),
    )
    assert(bytes.length === file.bytes && hash(bytes) === file.sha256, 'PACKAGE_BYTES_CHANGED')
    noSecrets(bytes, secrets)
  }
  if (raw) {
    const sourceRoot = path.join(artifact.provenance.sourceDirectory, 'files')
    assert(
      identityPath(await realpath(sourceRoot)).startsWith(realRoot + path.sep),
      'SOURCE_DIRECTORY_OUTSIDE_RUN',
    )
    for (const f of artifact.provenance.sourceFiles) {
      const bytes = await contained(sourceRoot, path.join(sourceRoot, filePath(f.path).slice(1)))
      assert(bytes.length === f.bytes && hash(bytes) === f.sha256, 'RAW_SOURCE_BYTES_CHANGED')
      noSecrets(bytes, secrets)
    }
  }
  assert(
    identityPath(artifact.directory).startsWith(identityPath(root) + path.sep),
    'PACKAGE_DIRECTORY_OUTSIDE_RUN',
  )
}
// Public evidence contains metadata only; comparison PNG bytes stay private.
export function assertPrivateCaptureMetadata(proof) {
  assert(
    proof.capturePathNormalization?.policy === 'ephemeral-private-captures-v2' &&
      hex64.test(proof.capturePathNormalization.rawProofSha256) &&
      proof.capturePathNormalization.actualPngValidation ===
        'sha256-bytes-viewport-crc-at-preparation',
    'PRIVATE_CAPTURE_POLICY_REQUIRED',
  )
  const distinct = new Set()
  let expected = 24
  for (const row of proof.rows)
    for (const side of ['local', 'reference']) {
      const records = proofCaptureRecords(row, side)
      expected += row[side].native?.captures?.length ?? 0
      for (const { capture: c, name } of records) {
        assert(c.path === name && !distinct.has(c.path), 'PRIVATE_CAPTURE_OUTSIDE_OR_REUSED')
        assert(
          c.storage === 'ephemeral-ci-private' &&
            hex64.test(c.sha256) &&
            Number.isSafeInteger(c.bytes) &&
            c.bytes >= 33 &&
            c.dimensions?.width === row.width &&
            c.dimensions?.height === row.height,
          'PRIVATE_CAPTURE_METADATA_INVALID',
        )
        distinct.add(c.path)
      }
    }
  assert(distinct.size === expected && expected >= 24, 'PRIVATE_CAPTURE_COUNT_MISMATCH')
  return distinct.size
}
function proofCaptureRecords(row, side) {
  const prefix = side + '-' + row.width + '-' + row.height + '-' + row.run + '-'
  return [
    ...row[side].samples.map((sample, i) => ({
      capture: sample.capture,
      name: prefix + i + '.png',
    })),
    ...(row[side].native?.captures ?? []).map((capture, i) => ({
      capture,
      name: prefix + 'native-' + i + '.png',
    })),
  ]
}

async function makePacket(target, artifact, result, configuration) {
  const { packetRoot, validationDirectory, secrets } = configuration
  assert(result.status === 'passed' && result.proofPath, 'VALIDATOR_PASSED_PROOF_REQUIRED')
  const rawBytes = await contained(validationDirectory, result.proofPath),
    rawProof = JSON.parse(rawBytes.toString())
  if (result.proofSha256)
    assert(hash(rawBytes) === result.proofSha256, 'VALIDATOR_PROOF_FILE_SHA_MISMATCH')
  assert(
    JSON.stringify(rawProof) === JSON.stringify(result.proof),
    'VALIDATOR_PROOF_OBJECT_FILE_MISMATCH',
  )
  assertAutomaticProof(artifact, rawProof, target)
  const proof = structuredClone(rawProof),
    paths = []
  let thumbnail = null
  for (const row of proof.rows)
    for (const side of ['local', 'reference'])
      for (const { capture, name } of proofCaptureRecords(row, side)) {
        const bytes = await contained(validationDirectory, capture.path)
        assert(
          bytes.length === capture.bytes &&
            hash(bytes) === capture.sha256 &&
            bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')),
          'NATIVE_CAPTURE_MISSING_OR_CHANGED',
        )
        let decoded
        try {
          decoded = PNG.sync.read(bytes, { checkCRC: true })
        } catch {
          assert(false, 'NATIVE_CAPTURE_INVALID_PNG')
        }
        assert(
          decoded.width === row.width && decoded.height === row.height,
          'NATIVE_CAPTURE_VIEWPORT_MISMATCH',
        )
        capture.path = name
        capture.storage = 'ephemeral-ci-private'
        capture.dimensions = { width: decoded.width, height: decoded.height }
        if (!thumbnail && side === 'local') thumbnail = { bytes, sha256: capture.sha256 }
      }
  assert(thumbnail, 'THUMBNAIL_CAPTURE_REQUIRED')
  const thumb = await contained(validationDirectory, result.thumbnailPath)
  assert(hash(thumb) === thumbnail.sha256, 'THUMBNAIL_SOURCE_MISMATCH')
  proof.acquisition = {
    sourceKind: 'official-codepen-snapshot',
    sourceCodeCopied: true,
    authoredReconstruction: false,
    candidateId: target.candidateId,
    candidateVersion: target.candidateVersion,
    canonicalUrl: target.canonicalUrl,
    sourceSignature: artifact.sourceSignature,
    sourceFiles: artifact.provenance.sourceFiles.map(({ path, sha256, bytes }) => ({
      path,
      sha256,
      bytes,
    })),
  }
  proof.capturePathNormalization = {
    policy: 'ephemeral-private-captures-v2',
    actualPngValidation: 'sha256-bytes-viewport-crc-at-preparation',
    publicEvidenceLimitation:
      'Comparison PNG bytes are ephemeral and not published; public audit verifies metadata, not a new visual comparison.',
    rawProofSha256: hash(rawBytes),
    changedFields:
      'capture.path/storage/dimensions only; plus this normalization/acquisition provenance',
  }
  assertPrivateCaptureMetadata(proof)
  const proofBytes = Buffer.from(JSON.stringify(proof, null, 2) + '\n'),
    proofPath = `docs/evidence/automatic-previews/${artifact.slug}/${artifact.version}.json`
  noSecrets(proofBytes, secrets)
  await immutable(packetRoot, proofPath, proofBytes)
  paths.push(proofPath)
  const thumbnailRelative = `${appRelative}/public/self-hosted-thumbnails/${artifact.slug}-${artifact.version}.png`
  await immutable(packetRoot, thumbnailRelative, thumbnail.bytes)
  paths.push(thumbnailRelative)
  for (const f of artifact.files) {
    const relative = `${appRelative}/public/runtime/${artifact.slug}/${artifact.version}${f.path}`,
      bytes = await contained(artifact.directory, path.join(artifact.directory, f.path.slice(1)))
    assert(hash(bytes) === f.sha256, 'COPY_PACKAGE_HASH_CHANGED')
    await immutable(packetRoot, relative, bytes)
    paths.push(relative)
  }
  return {
    artifact,
    paths,
    record: {
      version: artifact.version,
      ...(proof.displayKind ? { displayKind: proof.displayKind } : {}),
      canonicalUrl: artifact.canonicalUrl,
      origins: [],
      entryDocument: artifact.entryDocument,
      files: artifact.files.map((f) => f.path),
      publicationProof: {
        artifactSha256: artifact.artifactSha256,
        proofSha256: hash(proofBytes),
        commit: configuration.baseCommit,
        sourceCandidateVersion: target.candidateVersion,
        sourceSignature: artifact.sourceSignature,
        files: artifact.files,
        proofPath,
      },
    },
    proofSha256: hash(proofBytes),
  }
}
// Format only the mutable catalog. Proof, runtime and acquired source bytes are never passed here.
export async function serializeAutomatedPreviewCatalog(catalog, { root = repositoryRoot } = {}) {
  const filepath = path.join(root, catalogRelative)
  const configuration =
    (await resolveConfig(filepath)) ??
    (await resolveConfig(path.join(repositoryRoot, catalogRelative))) ??
    {}
  return Buffer.from(
    await format(JSON.stringify(catalog, null, 2) + '\n', {
      ...configuration,
      filepath,
      parser: 'json',
    }),
  )
}
function spawnGit(root, args, input) {
  return new Promise((resolve, reject) => {
    const child = spawn('git', args, {
        cwd: root,
        env: { ...process.env, GIT_LITERAL_PATHSPECS: '1' },
        stdio: ['pipe', 'pipe', 'pipe'],
      }),
      out = []
    let size = 0
    child.stdout.on('data', (b) => {
      size += b.length
      if (size > 16 * 1024 * 1024) child.kill()
      else out.push(b)
    })
    child.stderr.resume()
    child.on('error', () =>
      reject(Object.assign(new Error('GIT_PROCESS_FAILED'), { code: 'GIT_PROCESS_FAILED' })),
    )
    child.on('close', (code) =>
      code === 0
        ? resolve(Buffer.concat(out).toString())
        : reject(
            Object.assign(
              new Error(
                'GIT_' +
                  String(args[0])
                    .replace(/[^a-z]/gi, '')
                    .toUpperCase() +
                  '_FAILED',
              ),
              {
                code:
                  'GIT_' +
                  String(args.includes('commit') ? 'commit' : args[0])
                    .replace(/[^a-z]/gi, '_')
                    .toUpperCase() +
                  '_FAILED',
              },
            ),
          ),
    )
    child.stdin.end(input ?? undefined)
  })
}
function ciGuard(env, token = false) {
  assert(
    env.GITHUB_ACTIONS === 'true' && env.GITHUB_REPOSITORY === repository,
    'CI_REPOSITORY_ONLY',
  )
  if (token)
    assert(
      typeof env.GITHUB_TOKEN === 'string' && env.GITHUB_TOKEN.length > 0,
      'GITHUB_TOKEN_REQUIRED',
    )
}
async function gitIdentity(root, git) {
  const actual = (await git(['rev-parse', '--show-toplevel'])).trim()
  assert(identityPath(actual) === identityPath(root), 'GIT_REPOSITORY_ROOT_MISMATCH')
  const remote = (await git(['remote', 'get-url', 'origin'])).trim()
  assert(
    [
      'https://github.com/' + repository,
      'https://github.com/' + repository + '.git',
      'git@github.com:' + repository + '.git',
      'ssh://git@github.com/' + repository + '.git',
    ].includes(remote),
    'GIT_REMOTE_REPOSITORY_MISMATCH',
  )
}
async function syncMaster(root, git, env) {
  ciGuard(env, true)
  await gitIdentity(root, git)
  assert(
    (await git(['symbolic-ref', '--short', 'HEAD'])).trim() === 'master',
    'MASTER_BRANCH_REQUIRED',
  )
  assert((await git(['status', '--porcelain=v1', '-z'])) === '', 'USER_CHANGES_PRESENT')
  await git(['fetch', '--no-tags', 'origin', 'master'])
  await git(['rebase', 'origin/master'])
  assert((await git(['status', '--porcelain=v1', '-z'])) === '', 'WORKTREE_NOT_CLEAN_AFTER_REBASE')
}
async function dispatchCi(env) {
  ciGuard(env, true)
  const response = await fetch(
    'https://api.github.com/repos/' + repository + '/actions/workflows/ci.yml/dispatches',
    {
      method: 'POST',
      redirect: 'manual',
      headers: {
        authorization: 'Bearer ' + env.GITHUB_TOKEN,
        accept: 'application/vnd.github+json',
        'content-type': 'application/json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({ ref: 'master' }),
    },
  )
  assert(response.status === 204, 'GITHUB_CI_DISPATCH_FAILED')
}
function dependencies(overrides = {}) {
  const env = overrides.env ?? process.env,
    root = overrides.root ?? repositoryRoot,
    credentials = { keyId: env.INGESTION_KEY_ID ?? '', secret: env.INGESTION_HMAC_SECRET ?? '' }
  return {
    ...overrides,
    env,
    root,
    git: overrides.git ?? ((a, i) => spawnGit(root, a, i)),
    api:
      overrides.api ??
      (async (endpoint, value) => {
        assert(
          env.INGESTION_API_URL?.replace(/\/$/, '') === production &&
            credentials.keyId &&
            credentials.secret,
          'INGESTION_PRODUCTION_CREDENTIALS_REQUIRED',
        )
        const result = await sendSignedJson(production, apiPrefix + endpoint, value, credentials)
        return result.data
      }),
    dispatch: overrides.dispatch ?? (() => dispatchCi(env)),
  }
}
function initialReport(mode, env) {
  return {
    schemaVersion: 1,
    mode,
    startedAt: new Date().toISOString(),
    complete: false,
    runId: 'automatic-' + (env.GITHUB_RUN_ID ?? Date.now()) + '-' + randomUUID().slice(0, 8),
    scope:
      'Only original-source acquisition and four-run original comparison may be prepared. Ready is not publication. Git/CI deployment and server ASSETS gate are separate.',
    targets: [],
    failures: [],
    counts: {
      claimed: 0,
      sourceAcquired: 0,
      packaged: 0,
      prepared: 0,
      held: 0,
      failed: 0,
      ready: 0,
      published: 0,
      newlyPublished: 0,
      replacedOrAlreadyPublished: 0,
    },
    baseCommit: null,
    generatedCommit: null,
  }
}
async function saveReport(d, report) {
  const bytes = Buffer.from(JSON.stringify(report))
  noSecrets(bytes, knownSecrets(d.env))
  await atomic(path.join(d.root, reportRelative), report)
}
async function reportTarget(d, target, state, fields = {}) {
  const result = await d.api('/report', {
    candidateId: target.candidateId,
    candidateVersion: target.candidateVersion,
    leaseToken: target.leaseToken,
    state,
    ...fields,
  })
  assert(
    result?.candidateId === target.candidateId &&
      result.state === (state === 'failed' ? 'retryable' : state),
    'REPORT_ACKNOWLEDGEMENT_MISMATCH',
  )
  return result
}
function transient(code) {
  return (
    /TIMEOUT|UNAVAILABLE|5XX|NETWORK|DEPLOYMENT|COORDINATOR/.test(code) &&
    !/ACCESS|DENIED|BLOCK|RATE|FORBIDDEN/.test(code)
  )
}
export async function runAutomaticSelfHosting(options, overrides = {}) {
  const d = dependencies(overrides),
    limit = options.limit ?? 20,
    push = options.push === true,
    report = initialReport('run', d.env),
    active = new Map(),
    packets = [],
    blockedOrigins = new Set()
  let pushed = false
  assert(Number.isSafeInteger(limit) && limit >= 1 && limit <= 50, 'INVALID_LIMIT')
  const finish = () => saveReport(d, report)
  const seenCandidates = new Set()
  let stopClaims = false
  try {
    const coordinatorSha = hash(await readFile(fileURLToPath(import.meta.url)))
    if (push) await syncMaster(d.root, d.git, d.env)
    else await gitIdentity(d.root, d.git)
    assert(
      hash(await readFile(fileURLToPath(import.meta.url))) === coordinatorSha,
      'COORDINATOR_CHANGED_DURING_SYNC',
    )
    const base = (await d.git(['rev-parse', 'HEAD'])).trim()
    assert(hex40.test(base), 'PREPARATION_BASE_SHA_REQUIRED')
    report.baseCommit = base
    const acquire =
        d.acquire ??
        (await import('./automatic-snapshot-acquisition.mjs')).acquireAutomaticSnapshot,
      validate =
        d.validate ??
        (await import('./automatic-snapshot-validation.mjs')).validateAutomaticSnapshot,
      work = path.join(d.root, appRelative, '.wrangler/automatic-self-hosting/work', report.runId),
      packetRoot = path.join(work, 'packet'),
      catalogFile = path.join(d.root, catalogRelative),
      catalogBytes = await readFile(catalogFile),
      prior = JSON.parse(catalogBytes.toString())
    await mkdir(work, { recursive: true })
    while (report.counts.claimed < limit && !stopClaims) {
      const response = await d.api('/claim', {
        runId: report.runId,
        limit: Math.min(5, limit - report.counts.claimed),
      })
      assert(
        Array.isArray(response.targets) &&
          response.targets.length <= Math.min(5, limit - report.counts.claimed),
        'CLAIM_RESPONSE_INVALID',
      )
      if (!response.targets.length) break
      for (const target of response.targets) {
        assert(
          /^[a-z0-9-]+$/.test(target.slug) &&
            typeof target.candidateId === 'string' &&
            Number.isSafeInteger(target.candidateVersion) &&
            typeof target.leaseToken === 'string' &&
            !active.has(target.candidateId),
          'CLAIM_TARGET_INVALID',
        )
        active.set(target.candidateId, target)
        report.counts.claimed++
      }
      for (const target of response.targets) {
        const safe = publicTarget(target),
          trace = {
            candidateId: safe.candidateId,
            slug: safe.slug,
            candidateVersion: safe.candidateVersion,
            state: 'processing',
          }
        report.targets.push(trace)
        try {
          if (seenCandidates.has(target.candidateId)) {
            stopClaims = true
            await reportTarget(d, target, 'failed', {
              failureCode: 'AUTOMATIC_RUN_ALREADY_ATTEMPTED',
              failureDetail:
                'This candidate was already attempted in this run; wait for a new scheduled lease.',
            })
            active.delete(target.candidateId)
            trace.state = 'not-retried-in-same-run'
            continue
          }
          seenCandidates.add(target.candidateId)
          const directory = path.join(work, target.slug, 'acquisition'),
            acquired = await acquire(safe, { directory, blockedOrigins })
          if (acquired.sourceAcquired || acquired.status === 'acquired') {
            report.counts.sourceAcquired++
            trace.sourceAcquired = true
            if (acquired.sourceAcquired?.resolvedCanonicalUrl)
              trace.resolvedCanonicalUrl = acquired.sourceAcquired.resolvedCanonicalUrl
          }
          if (acquired.diagnostic) trace.acquisitionDiagnostic = acquired.diagnostic
          if (acquired.status !== 'acquired') {
            if (acquired.blockedOrigin) blockedOrigins.add(acquired.blockedOrigin)
            throw Object.assign(new Error('ACQUISITION_HELD'), {
              code: acquired.code ?? 'SNAPSHOT_ACQUISITION_HELD',
              expectedHold: true,
            })
          }
          report.counts.packaged++
          const artifact = acquired.artifact,
            validationDirectory = path.join(work, target.slug, 'validation'),
            validation = await validate(artifact, {
              outputDirectory: validationDirectory,
              blockedReferenceOrigins: blockedOrigins,
            })
          if (validation.status !== 'passed')
            throw Object.assign(new Error('VALIDATION_HELD'), {
              code: validation.code ?? 'SNAPSHOT_VALIDATION_HELD',
              expectedHold: true,
            })
          assertAutomaticProof(artifact, validation.proof, safe)
          await verifyPackage(artifact, work, knownSecrets(d.env, [target]), true)
          const packet = await makePacket(safe, artifact, validation, {
            packetRoot,
            validationDirectory,
            secrets: knownSecrets(d.env, [target]),
            baseCommit: base,
          })
          packets.push({ ...packet, target })
          trace.state = 'prepared'
          trace.version = artifact.version
          trace.artifactSha256 = artifact.artifactSha256
          trace.proofSha256 = packet.proofSha256
          report.counts.prepared++
          if (!push) {
            await reportTarget(d, target, 'failed', {
              failureCode: 'REQUIRES_DEPLOYMENT',
              failureDetail: 'Stage-only preparation requires a separate authorized CI deployment.',
            })
            active.delete(target.candidateId)
            trace.state = 'stage-only-requires-deployment'
          }
        } catch (error) {
          const code = safeCode(error)
          const expectedHold = error.expectedHold === true || code === 'SECRET_IN_PUBLIC_OUTPUT'
          trace.state = expectedHold ? 'held' : 'failed'
          trace.code = code
          if (expectedHold) report.counts.held++
          else {
            report.counts.failed++
            report.failures.push({ candidateId: target.candidateId, code })
          }
          try {
            await reportTarget(d, target, !expectedHold || transient(code) ? 'failed' : 'blocked', {
              failureCode: code,
              failureDetail:
                'Automatic acquisition or original comparison did not pass. Inspect the safe CI failure code.',
            })
            active.delete(target.candidateId)
          } catch {
            report.failures.push({ candidateId: target.candidateId, code: 'HELD_REPORT_FAILED' })
          }
        }
        await finish()
      }
    }
    if (push && packets.length) {
      assert(
        hash(await readFile(catalogFile)) === hash(catalogBytes),
        'AUTOMATED_CATALOG_CHANGED_DURING_PREPARATION',
      )
      assert(
        (await d.git(['status', '--porcelain=v1', '-z'])) === '',
        'USER_CHANGES_DURING_PREPARATION',
      )
      const merged = { ...prior },
        allowed = []
      for (const p of packets) {
        if (merged[p.artifact.slug])
          assert(
            merged[p.artifact.slug].canonicalUrl === p.artifact.canonicalUrl,
            'AUTOMATED_CATALOG_SOURCE_CONFLICT',
          )
        for (const rel of p.paths) {
          const bytes = await contained(packetRoot, path.join(packetRoot, rel))
          noSecrets(bytes, knownSecrets(d.env, [p.target]))
          await immutable(d.root, rel, bytes)
          allowed.push(rel)
        }
        merged[p.artifact.slug] = p.record
      }
      const mergedBytes = await serializeAutomatedPreviewCatalog(merged, { root: d.root })
      noSecrets(mergedBytes, knownSecrets(d.env, [...active.values()]))
      assert(
        hash(await readFile(catalogFile)) === hash(catalogBytes),
        'AUTOMATED_CATALOG_CHANGED_BEFORE_WRITE',
      )
      await writeFile(catalogFile, mergedBytes)
      allowed.push(catalogRelative)
      const approved = [...new Set(allowed)]
      assert(
        (await d.git(['diff', '--cached', '--name-only', '-z'])) === '',
        'PREEXISTING_STAGED_CHANGES',
      )
      await d.git(
        ['add', '--force', '--pathspec-from-file=-', '--pathspec-file-nul'],
        Buffer.from(approved.join('\0') + '\0'),
      )
      const staged = (await d.git(['diff', '--cached', '--name-only', '-z']))
        .split('\0')
        .filter(Boolean)
      assert(
        staged.length > 0 && staged.every((p) => approved.includes(p)),
        'STAGED_PATH_OUTSIDE_ALLOWLIST',
      )
      await d.git([
        '-c',
        'user.name=github-actions[bot]',
        '-c',
        'user.email=41898282+github-actions[bot]@users.noreply.github.com',
        'commit',
        '-m',
        'Publish verified automatic previews (' + packets.length + ')',
      ])
      assert(
        (await d.git(['status', '--porcelain=v1', '-z'])) === '',
        'USER_CHANGES_BEFORE_FINAL_SYNC',
      )
      await d.git(['fetch', '--no-tags', 'origin', 'master'])
      await d.git(['rebase', 'origin/master'])
      const generated = (await d.git(['rev-parse', 'HEAD'])).trim()
      assert(hex40.test(generated), 'GENERATED_COMMIT_SHA_REQUIRED')
      report.generatedCommit = generated
      await d.git(['push', 'origin', 'HEAD:master'])
      pushed = true
      for (const p of packets) {
        try {
          await reportTarget(d, p.target, 'ready', {
            version: p.artifact.version,
            artifactSha256: p.artifact.artifactSha256,
            proofSha256: p.proofSha256,
            commit: base,
          })
          active.delete(p.target.candidateId)
          report.counts.ready++
          report.targets.find((t) => t.candidateId === p.target.candidateId).state =
            'ready-awaiting-ci-publication'
        } catch {
          report.failures.push({
            candidateId: p.target.candidateId,
            code: 'READY_REPORT_FAILED_AFTER_PUSH',
            leaseRecovery:
              'Server lease expiry or ready-list reconciliation; no lease token is persisted.',
          })
        }
      }
      await d.dispatch()
      report.ciDispatched = true
    }
    if (push && !pushed) {
      const ready = await readReady(d, report)
      assert(Array.isArray(ready.items), 'READY_RESPONSE_INVALID')
      const matching = ready.items.filter(
        (t) =>
          prior[t.slug]?.version === t.version &&
          prior[t.slug]?.publicationProof?.commit === t.commit,
      )
      if (matching.length) {
        await d.dispatch()
        report.ciDispatched = true
        report.ciDispatchForExistingReady = true
        report.existingReadyCount = matching.length
      }
    }
    report.complete = report.failures.length === 0
    return report
  } catch (error) {
    report.failures.push({ code: safeCode(error) })
    report.complete = false
    return report
  } finally {
    for (const target of active.values()) {
      try {
        await reportTarget(d, target, 'failed', {
          failureCode: pushed ? 'DEPLOYMENT_REPORT_FAILED' : 'COORDINATOR_ABORTED',
          failureDetail:
            'The coordinator did not complete publication preparation; retry only through a new server lease.',
        })
      } catch {
        report.failures.push({
          candidateId: target.candidateId,
          code: 'LEASE_RECOVERY_REQUIRES_RECONCILIATION',
        })
      }
    }
    report.complete = report.complete && report.failures.length === 0
    report.finishedAt = new Date().toISOString()
    await finish()
  }
}
export async function publishAutomaticSelfHosting(overrides = {}) {
  const d = dependencies(overrides),
    report = initialReport('publish', d.env)
  try {
    ciGuard(d.env)
    await gitIdentity(d.root, d.git)
    const deployed = d.env.SELF_HOSTING_DEPLOYMENT_COMMIT ?? d.env.GITHUB_SHA
    assert(
      hex40.test(deployed ?? '') && (await d.git(['rev-parse', 'HEAD'])).trim() === deployed,
      'DEPLOYMENT_CHECKOUT_SHA_MISMATCH',
    )
    report.deploymentCommit = deployed
    const catalog = JSON.parse(await readFile(path.join(d.root, catalogRelative), 'utf8')),
      response = await readReady(d, report)
    assert(Array.isArray(response.items), 'READY_RESPONSE_INVALID')
    for (const item of response.items) {
      const trace = { candidateId: item.candidateId, slug: item.slug, state: 'checking' }
      report.targets.push(trace)
      try {
        const snapshot = catalog[item.slug],
          p = snapshot?.publicationProof
        assert(
          p &&
            snapshot.version === item.version &&
            p.commit === item.commit &&
            hex40.test(p.commit),
          'READY_DEPLOYED_CATALOG_MISMATCH',
        )
        try {
          await d.git(['merge-base', '--is-ancestor', p.commit, deployed])
        } catch {
          assert(false, 'PREPARATION_BASE_NOT_DEPLOYMENT_ANCESTOR')
        }
        localRelative(p.proofPath)
        assert(
          p.proofPath === `docs/evidence/automatic-previews/${item.slug}/${item.version}.json`,
          'PUBLIC_PROOF_PATH_MISMATCH',
        )
        const proofBytes = await contained(d.root, path.join(d.root, p.proofPath))
        assert(hash(proofBytes) === p.proofSha256, 'PUBLIC_PROOF_SHA_MISMATCH')
        const proof = JSON.parse(proofBytes.toString()),
          directory = path.join(d.root, appRelative, 'public/runtime', item.slug, item.version),
          manifest = JSON.parse(
            (await contained(directory, path.join(directory, 'SOURCE_MANIFEST.json'))).toString(),
          ),
          artifact = {
            slug: item.slug,
            version: item.version,
            canonicalUrl: snapshot.canonicalUrl,
            origins: snapshot.origins,
            entryDocument: snapshot.entryDocument,
            files: p.files,
            artifactSha256: p.artifactSha256,
            sourceSignature: p.sourceSignature,
            directory,
            provenance: manifest,
          },
          target = {
            slug: item.slug,
            canonicalUrl: snapshot.canonicalUrl,
            candidateId: item.candidateId,
            candidateVersion: p.sourceCandidateVersion,
          }
        assertAutomaticProof(artifact, proof, target)
        assert(snapshot.displayKind === proof.displayKind, 'PUBLIC_DISPLAY_KIND_MISMATCH')
        await verifyPackage(artifact, d.root, knownSecrets(d.env), false)
        assertPrivateCaptureMetadata(proof)
        const thumbnail = await contained(
          d.root,
          path.join(
            d.root,
            appRelative +
              '/public/self-hosted-thumbnails/' +
              item.slug +
              '-' +
              item.version +
              '.png',
          ),
        )
        assert(
          hash(thumbnail) === proof.rows[0].local.samples[0].capture.sha256,
          'PUBLIC_THUMBNAIL_CHANGED',
        )
        const result = await d.api('/publish', { candidateIds: [item.candidateId] })
        assert(
          result.items?.length === 1 &&
            result.items[0].candidateId === item.candidateId &&
            result.items[0].version === item.version &&
            result.items[0].runtimeVerified === true,
          'PUBLICATION_ACKNOWLEDGEMENT_INVALID',
        )
        trace.state = 'published'
        trace.version = item.version
        trace.alreadyPublished = result.items[0].alreadyPublished
        report.counts.published++
        if (result.items[0].alreadyPublished) report.counts.replacedOrAlreadyPublished++
        else report.counts.newlyPublished++
      } catch (error) {
        trace.state = 'failed'
        trace.code = safeCode(error)
        report.failures.push({ candidateId: item.candidateId, code: trace.code })
      }
    }
    report.complete = report.failures.length === 0
    return report
  } catch (error) {
    report.failures.push({ code: safeCode(error) })
    return report
  } finally {
    report.finishedAt = new Date().toISOString()
    await saveReport(d, report)
  }
}
export async function bootstrapAutomaticSelfHosting(options, overrides = {}) {
  const d = dependencies(overrides),
    report = initialReport('bootstrap', d.env)
  report.scope =
    'Queue exactly the recorded 102 existing public CodePen entries. This does not publish, hide, acquire source, validate execution or mutate Git.'
  try {
    const relative = options.file
    assert(
      relative === 'docs/evidence/DISCOVERY_PUBLICATION_2026-12-09.json',
      'BOOTSTRAP_RECORDED_PUBLICATION_FILE_ONLY',
    )
    const bytes = await contained(d.root, path.join(d.root, relative)),
      input = JSON.parse(bytes.toString())
    assert(
      input.complete === true &&
        input.newPublicEntriesVerified === 102 &&
        Array.isArray(input.items) &&
        input.items.length === 102,
      'BOOTSTRAP_PUBLICATION_EVIDENCE_INVALID',
    )
    const seen = new Set(),
      items = input.items.map((item) => {
        assert(
          /^[a-z0-9-]+$/.test(item.slug) &&
            typeof item.canonicalUrl === 'string' &&
            /^https:\/\/codepen\.io\//.test(item.canonicalUrl) &&
            item.api === 200 &&
            item.previewKind === 'codepen' &&
            item.runtimeVerified === false &&
            !seen.has(item.slug),
          'BOOTSTRAP_PUBLIC_IDENTITY_INVALID',
        )
        seen.add(item.slug)
        return { slug: item.slug, canonicalUrl: item.canonicalUrl }
      })
    report.inputEvidenceSha256 = hash(bytes)
    report.counts.bootstrapQueued = 0
    report.counts.bootstrapSkipped = 0
    for (let i = 0; i < items.length; i += 50) {
      const batch = items.slice(i, i + 50),
        result = await d.api('/bootstrap', { items: batch })
      assert(
        Array.isArray(result.items) && result.items.length === batch.length,
        'BOOTSTRAP_ACKNOWLEDGEMENT_INVALID',
      )
      const matched = new Set()
      for (const row of result.items) {
        assert(
          batch.some((b) => b.slug === row.slug) &&
            !matched.has(row.slug) &&
            typeof row.queued === 'boolean',
          'BOOTSTRAP_ACKNOWLEDGEMENT_IDENTITY_MISMATCH',
        )
        matched.add(row.slug)
        report.targets.push({
          slug: row.slug,
          queued: row.queued,
          reason: safeCode({ code: row.reason }),
        })
        if (row.queued) report.counts.bootstrapQueued++
        else report.counts.bootstrapSkipped++
      }
    }
    report.complete = true
    return report
  } catch (error) {
    report.failures.push({ code: safeCode(error) })
    return report
  } finally {
    report.finishedAt = new Date().toISOString()
    await saveReport(d, report)
  }
}

if (
  process.argv[1] &&
  identityPath(process.argv[1]) === identityPath(fileURLToPath(import.meta.url))
) {
  try {
    const options = parseAutomaticArguments(process.argv.slice(2)),
      report =
        options.command === 'run'
          ? await runAutomaticSelfHosting(options)
          : options.command === 'bootstrap'
            ? await bootstrapAutomaticSelfHosting(options)
            : await publishAutomaticSelfHosting()
    console.log(JSON.stringify(report, null, 2))
    if (!report.complete) process.exitCode = 1
  } catch (error) {
    console.error(safeCode(error))
    process.exitCode = 1
  }
}
