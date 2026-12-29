import { invalidateCatalog } from './catalogMetrics'
import { fetchRuntimeAsset } from './runtimeAssetFetch'
import automatedData from './automatedPreviewCatalog.json'
import reviewedPolicies from './reviewedSelfHostingPolicies.json'
import reviewedPoliciesV2 from './reviewedSelfHostingPoliciesV2.json'
import tooltip from './reviewedTooltip.json'
import legacyPolicies from './reviewedLegacyAcquisitionPolicies.json'
import { applyReviewedCodeMetadata } from './reviewedCodeMetadata'
import originalData from './internalPreviewCatalog.json'
import reconstructedData from './reconstructedPreviewCatalog.json'
import rebuiltData from './rebuiltPreviewCatalog.json'
import hold from './reviewedQualityHold.json'
import { IngestionApiError } from './ingestion'
import { parseCodePenUrl } from '../src/shared/codepenUrl'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy'
import { classifyCode, isGenericExampleTitle } from '../src/shared/codeClassification'
import {
  classificationSource,
  classificationPaths,
  classificationTagStatements,
  type ClassifiedSource,
} from './codeMetadata'

interface Env {
  DB: D1Database
  ASSETS: Fetcher
}
interface Row {
  candidate_id: string
  entry_id: string
  slug: string
  title: string
  entry_status: string
  candidate_status: string
  canonical_url: string
  creator_name: string | null
  license_code: string | null
  metadata_json: string
  version: number
  runtime_verified: number
}
interface Proof {
  version: string
  artifactSha256: string
  proofSha256: string
  commit: string
}
interface Hosting extends Partial<Proof> {
  state: string
  attempts: number
  candidateVersion?: number
  runId?: string
  leaseToken?: string | null
  leaseExpiresAt?: string | null
  entryId?: string
  slug?: string
  canonicalUrl?: string
  sourceCandidateVersion?: number
  readyCandidateVersion?: number
  publicationToken?: string
  [key: string]: unknown
}
interface Asset {
  path: string
  sha256: string
  bytes: number
}
interface Snapshot {
  displayKind?: 'static' | 'interactive'
  version: string
  canonicalUrl: string
  origins: string[]
  files: string[]
  entryDocument?: 'index' | 'directory'
  publicationProof: {
    sourceSignature?: string
    artifactSha256: string
    proofSha256: string
    commit: string
    sourceCandidateVersion: number
    files: Asset[]
  }
}
const automated = automatedData as Record<string, unknown>,
  existing = { ...originalData, ...reconstructedData, ...rebuiltData } as Record<
    string,
    { canonicalUrl: string }
  >
const join = `SELECT c.id candidate_id,e.id entry_id,e.slug,e.title,e.status entry_status,c.status candidate_status,s.canonical_url,s.creator_name,s.license_code,c.metadata_json,c.version,e.runtime_verified FROM candidates c JOIN animation_entries e ON e.candidate_id=c.id AND e.source_id=c.source_id JOIN sources s ON s.id=c.source_id JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.canonical_url=s.canonical_url AND p.active=1 WHERE s.type='codepen'`
const active = "c.status IN ('analyzing','review','approved') AND e.status IN ('draft','published')"
const reviewedRevision = 'D087-native-static-v1'
const reviewedRevisionV2 = 'D087-native-static-v2'
const legacyAcquisitionRevision = 'D089-public-legacy-srcdoc-v1'
function reviewedRetry(row: Row, h: Hosting): string | null {
  if (
    h.state === 'blocked' &&
    h.failureCode === 'SNAPSHOT_NATIVE_PROOF_REQUIRED' &&
    h.reviewedPolicyRevision !== tooltip.policyId &&
    row.slug === tooltip.slug &&
    row.canonical_url === tooltip.canonicalUrl
  )
    return tooltip.policyId
  if (
    h.state === 'blocked' &&
    h.reviewedPolicyRevision !== legacyAcquisitionRevision &&
    h.failureCode === 'LEGACY_SOURCE_REQUIRES_APPROVED_IMPORT' &&
    (legacyPolicies as Record<string, string>)[row.slug] === row.canonical_url &&
    /^[A-Za-z0-9]{5,8}$/.test(parseCodePenUrl(row.canonical_url)?.penId ?? '')
  )
    return legacyAcquisitionRevision
  if (
    h.state === 'blocked' &&
    h.reviewedPolicyRevision !== reviewedRevisionV2 &&
    (reviewedPoliciesV2 as Record<string, string>)[row.slug] === row.canonical_url &&
    (['EXTERNAL_RESOURCE_NOT_BUNDLED', 'SNAPSHOT_NATIVE_PROOF_REQUIRED'].includes(
      String(h.failureCode),
    ) ||
      (h.failureCode === 'BARE_MODULE_SPECIFIER_UNSUPPORTED' &&
        row.slug === 'pen-01m9csrj51vwbfcrdcbgz6tdyg'))
  )
    return reviewedRevisionV2
  return h.state === 'blocked' &&
    h.reviewedPolicyRevision !== reviewedRevision &&
    (reviewedPolicies as Record<string, string>)[row.slug] === row.canonical_url &&
    ((h.failureCode === 'EXTERNAL_RESOURCE_NOT_BUNDLED' &&
      row.slug === 'pen-01m9csqxknpbxktf9hxhrn443e') ||
      ['SNAPSHOT_NATIVE_PROOF_REQUIRED', 'SNAPSHOT_EMPTY_RENDER', 'SNAPSHOT_UNSAFE_HTML'].includes(
        String(h.failureCode),
      ) ||
      (h.failureCode === 'SNAPSHOT_REFERENCE_BYTES_CHANGED' &&
        ['pen-01m9csrps5f6msg4n6tjr0yhyq', 'pen-01m9csr443k2r3armtkgm2mgw6'].includes(row.slug)))
    ? reviewedRevision
    : null
}
function fail(status: number, code: string, message = code): never {
  throw new IngestionApiError(status, code, message)
}
function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) fail(400, 'SELF_HOSTING_INVALID_OBJECT')
  return v as Record<string, unknown>
}
function body(raw: string): Record<string, unknown> {
  try {
    return object(JSON.parse(raw))
  } catch (error) {
    if (error instanceof IngestionApiError) throw error
    return fail(400, 'SELF_HOSTING_INVALID_JSON')
  }
}
function str(v: unknown, pattern: RegExp, name: string): string {
  if (typeof v !== 'string' || !pattern.test(v)) fail(400, 'SELF_HOSTING_INVALID_' + name)
  return v
}
function metadata(row: Row): { root: Record<string, unknown>; hosting: Hosting | undefined } {
  let root: Record<string, unknown>
  try {
    root = object(JSON.parse(row.metadata_json))
  } catch {
    return fail(409, 'SELF_HOSTING_CORRUPT_METADATA')
  }
  let hosting: Hosting | undefined
  if (root.selfHosting !== undefined) {
    const value = object(root.selfHosting)
    if (
      typeof value.state !== 'string' ||
      !Number.isSafeInteger(value.attempts) ||
      (value.attempts as number) < 0
    )
      fail(409, 'SELF_HOSTING_CORRUPT_STATE')
    hosting = value as Hosting
  }
  return { root, hosting }
}
function eligible(row: Row): void {
  if (
    !['analyzing', 'review', 'approved'].includes(row.candidate_status) ||
    !['draft', 'published'].includes(row.entry_status)
  )
    fail(409, 'SELF_HOSTING_ENTRY_NOT_ELIGIBLE')
  if (parseCodePenUrl(row.canonical_url)?.canonicalUrl !== row.canonical_url)
    fail(409, 'SELF_HOSTING_CANONICAL_MISMATCH')
}
async function find(env: Env, candidateId: string): Promise<Row> {
  const row = await env.DB.prepare(join + ' AND c.id=?')
    .bind(candidateId)
    .first<Row>()
  if (!row) fail(404, 'SELF_HOSTING_CANDIDATE_NOT_FOUND')
  return row
}
function sameTarget(row: Row, h: Hosting): void {
  if (
    h.entryId !== row.entry_id ||
    h.slug !== row.slug ||
    h.canonicalUrl !== row.canonical_url ||
    h.candidateVersion !== row.version
  )
    fail(409, 'SELF_HOSTING_TARGET_CHANGED')
}
async function cas(
  env: Env,
  row: Row,
  next: Record<string, unknown>,
  now: string,
): Promise<boolean> {
  const result = await env.DB.prepare(
    `UPDATE candidates SET metadata_json=?,version=version+1,updated_at=? WHERE id=? AND version=? AND metadata_json=? AND status IN ('analyzing','review','approved') AND EXISTS(SELECT 1 FROM animation_entries e JOIN sources s ON s.id=e.source_id JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.canonical_url=s.canonical_url AND p.active=1 WHERE e.id=? AND e.candidate_id=candidates.id AND e.source_id=candidates.source_id AND e.slug=? AND s.canonical_url=? AND e.status IN ('draft','published'))`,
  )
    .bind(
      JSON.stringify(next),
      now,
      row.candidate_id,
      row.version,
      row.metadata_json,
      row.entry_id,
      row.slug,
      row.canonical_url,
    )
    .run()
  return result.meta.changes === 1
}
export async function claimSelfHosting(raw: string, env: Env) {
  const b = body(raw),
    runId = str(b.runId, /^[A-Za-z0-9._:-]{1,128}$/, 'RUN_ID'),
    limit = b.limit ?? 5
  if (!Number.isSafeInteger(limit) || (limit as number) < 1 || (limit as number) > 5)
    fail(400, 'SELF_HOSTING_INVALID_LIMIT')
  const now = new Date().toISOString(),
    rows = await env.DB.prepare(
      join +
        ` AND ${active} AND json_valid(c.metadata_json) AND (json_extract(c.metadata_json,'$.selfHosting.state') IN ('queued','retryable') OR (json_extract(c.metadata_json,'$.selfHosting.state')='leased' AND json_extract(c.metadata_json,'$.selfHosting.leaseExpiresAt')<=?) OR (json_extract(c.metadata_json,'$.selfHosting.state')='blocked' AND e.slug IN (${Object.keys(
          reviewedPolicies,
        )
          .map(() => '?')
          .join(
            ',',
          )}) AND COALESCE(json_extract(c.metadata_json,'$.selfHosting.reviewedPolicyRevision'),'')<>?) OR (json_extract(c.metadata_json,'$.selfHosting.state')='blocked' AND e.slug IN (${Object.keys(
          reviewedPoliciesV2,
        )
          .map(() => '?')
          .join(
            ',',
          )}) AND COALESCE(json_extract(c.metadata_json,'$.selfHosting.reviewedPolicyRevision'),'')<>?) OR (json_extract(c.metadata_json,'$.selfHosting.state')='blocked' AND e.slug IN (${Object.keys(
          legacyPolicies,
        )
          .map(() => '?')
          .join(
            ',',
          )}) AND json_extract(c.metadata_json,'$.selfHosting.failureCode')='LEGACY_SOURCE_REQUIRES_APPROVED_IMPORT' AND COALESCE(json_extract(c.metadata_json,'$.selfHosting.reviewedPolicyRevision'),'')<>?) OR
          (json_extract(c.metadata_json,'$.selfHosting.state')='blocked' AND e.slug=? AND s.canonical_url=?
          AND json_extract(c.metadata_json,'$.selfHosting.failureCode')='SNAPSHOT_NATIVE_PROOF_REQUIRED'
          AND COALESCE(json_extract(c.metadata_json,'$.selfHosting.reviewedPolicyRevision'),'')<>?)) ORDER BY c.updated_at,c.id LIMIT 50`,
    )
      .bind(
        now,
        ...Object.keys(reviewedPolicies),
        reviewedRevision,
        ...Object.keys(reviewedPoliciesV2),
        reviewedRevisionV2,
        ...Object.keys(legacyPolicies),
        legacyAcquisitionRevision,
        tooltip.slug,
        tooltip.canonicalUrl,
        tooltip.policyId,
      )
      .all<Row>(),
    targets = []
  for (const row of rows.results) {
    if (targets.length >= (limit as number)) break
    eligible(row)
    const { root, hosting: h } = metadata(row)
    if (
      !h ||
      (!['queued', 'retryable', 'leased'].includes(h.state) && !reviewedRetry(row, h)) ||
      (h.state === 'retryable' && h.runId === runId)
    )
      continue
    if (
      h.state === 'leased' &&
      (!h.leaseExpiresAt ||
        !Number.isFinite(Date.parse(h.leaseExpiresAt)) ||
        Date.parse(h.leaseExpiresAt) > Date.now())
    )
      continue
    const leaseToken = crypto.randomUUID(),
      leaseExpiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      candidateVersion = row.version + 1,
      next: Hosting = {
        ...h,
        state: 'leased',
        attempts: h.attempts + 1,
        runId,
        leaseToken,
        leaseExpiresAt,
        candidateVersion,
        entryId: row.entry_id,
        slug: row.slug,
        canonicalUrl: row.canonical_url,
        failureCode: null,
        failureDetail: null,
        ...(reviewedRetry(row, h)
          ? {
              reviewedPolicyRevision: reviewedRetry(row, h),
              reviewedPreviousFailure: h.failureCode,
              reviewedPreviousRun: h.runId,
            }
          : {}),
      }
    if (!(await cas(env, row, { ...root, selfHosting: next }, now))) continue
    targets.push({
      candidateId: row.candidate_id,
      entryId: row.entry_id,
      slug: row.slug,
      title: row.title,
      canonicalUrl: row.canonical_url,
      creatorName: row.creator_name ?? '',
      licenseCode: row.license_code ?? 'unknown',
      candidateVersion,
      leaseToken,
      leaseExpiresAt,
      alreadyPublished: row.entry_status === 'published',
    })
  }
  return { runId, targets }
}
export async function reportSelfHosting(raw: string, env: Env) {
  const b = body(raw),
    id = str(b.candidateId, /^[A-Za-z0-9_-]{1,100}$/, 'CANDIDATE_ID'),
    token = str(b.leaseToken, /^[a-f0-9-]{36}$/, 'LEASE_TOKEN')
  if (
    !Number.isSafeInteger(b.candidateVersion) ||
    (b.candidateVersion as number) < 1 ||
    !['blocked', 'failed', 'ready'].includes(String(b.state))
  )
    fail(400, 'SELF_HOSTING_INVALID_REPORT')
  const row = await find(env, id)
  eligible(row)
  const { root, hosting: h } = metadata(row)
  if (
    !h ||
    h.state !== 'leased' ||
    h.leaseToken !== token ||
    row.version !== b.candidateVersion ||
    !h.leaseExpiresAt ||
    !Number.isFinite(Date.parse(h.leaseExpiresAt)) ||
    Date.parse(h.leaseExpiresAt) <= Date.now()
  )
    fail(409, 'SELF_HOSTING_STALE_LEASE')
  sameTarget(row, h)
  const now = new Date().toISOString()
  let next: Hosting = {
    ...h,
    state: b.state === 'failed' ? 'retryable' : String(b.state),
    candidateVersion: row.version + 1,
    reportedAt: now,
    sourceCandidateVersion: row.version,
    ...(b.state === 'ready' ? { readyCandidateVersion: row.version + 1 } : {}),
    leaseToken: null,
    leaseExpiresAt: null,
  }
  if (b.state === 'ready') {
    if (
      (b.failureCode !== undefined && b.failureCode !== null) ||
      (b.failureDetail !== undefined && b.failureDetail !== null)
    )
      fail(400, 'SELF_HOSTING_READY_HAS_FAILURE')
    next = {
      ...next,
      version: str(b.version, /^[a-f0-9]{20}$/, 'VERSION'),
      artifactSha256: str(b.artifactSha256, /^[a-f0-9]{64}$/, 'ARTIFACT_SHA'),
      proofSha256: str(b.proofSha256, /^[a-f0-9]{64}$/, 'PROOF_SHA'),
      commit: str(b.commit, /^[a-f0-9]{40}$/, 'COMMIT'),
      failureCode: null,
      failureDetail: null,
    }
  } else {
    next.failureCode = str(b.failureCode, /^[A-Z][A-Z0-9_]{1,79}$/, 'FAILURE_CODE')
    if (
      typeof b.failureDetail !== 'string' ||
      !b.failureDetail.trim() ||
      b.failureDetail.length > 2000
    )
      fail(400, 'SELF_HOSTING_INVALID_FAILURE_DETAIL')
    // Never persist client failure text: it may contain a lease, source code or credentials.
    next.failureDetail =
      '자체 실행 처리 실패 (' +
      next.failureCode +
      '). 상세 내용은 인증된 CI 실행 로그에서 확인하세요.'
    delete next.version
    delete next.artifactSha256
    delete next.proofSha256
    delete next.commit
  }
  if (!(await cas(env, row, { ...root, selfHosting: next }, now)))
    fail(409, 'SELF_HOSTING_REPORT_CAS_CONFLICT')
  return { candidateId: id, state: next.state, candidateVersion: row.version + 1, published: false }
}
function assetPath(v: unknown): string {
  const p = str(v, /^\/[A-Za-z0-9_@./-]{1,500}$/, 'ASSET_PATH')
  if (p.includes('//') || p.split('/').some((s) => s === '.' || s === '..'))
    fail(409, 'SELF_HOSTING_INVALID_ASSET_PATH')
  return p
}
function deployed(row: Row, h: Hosting, input: unknown = automated[row.slug]): Snapshot {
  if (!input) fail(409, 'SELF_HOSTING_ARTIFACT_NOT_DEPLOYED')
  const s = object(input),
    p = object(s.publicationProof)
  if (
    s.canonicalUrl !== row.canonical_url ||
    s.version !== h.version ||
    p.artifactSha256 !== h.artifactSha256 ||
    p.proofSha256 !== h.proofSha256 ||
    p.commit !== h.commit ||
    p.sourceCandidateVersion !== h.sourceCandidateVersion
  )
    fail(409, 'SELF_HOSTING_DEPLOYED_PROOF_MISMATCH')
  if (
    !Array.isArray(s.origins) ||
    s.origins.length ||
    !Array.isArray(s.files) ||
    !s.files.length ||
    !Array.isArray(p.files) ||
    p.files.length !== s.files.length ||
    p.files.length > 40 ||
    (s.entryDocument !== undefined && !['index', 'directory'].includes(String(s.entryDocument))) ||
    (s.displayKind !== undefined && !['static', 'interactive'].includes(String(s.displayKind)))
  )
    fail(409, 'SELF_HOSTING_INVALID_DEPLOYED_MANIFEST')
  const paths = new Set<string>()
  for (const f of p.files) {
    const a = object(f),
      path = assetPath(a.path)
    if (
      paths.has(path) ||
      !s.files.includes(path) ||
      typeof a.sha256 !== 'string' ||
      !/^[a-f0-9]{64}$/.test(a.sha256) ||
      !Number.isSafeInteger(a.bytes) ||
      (a.bytes as number) < 0
    )
      fail(409, 'SELF_HOSTING_INVALID_DEPLOYED_FILES')
    paths.add(path)
  }
  if (paths.size !== s.files.length || !paths.has('/index.html'))
    fail(409, 'SELF_HOSTING_ENTRY_FILE_MISSING')
  return input as Snapshot
}
async function digest(bytes: ArrayBuffer): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
// publicationProof.commit is the preparation BASE commit, not the generated deployment head.
// Router HMAC and CI's base-is-ancestor check are separate trust boundaries. This endpoint
// proves only that the ready proof matches the deployed CI catalog and every ASSETS byte.
async function verifyAssets(
  snapshot: Snapshot,
  slug: string,
  env: Env,
): Promise<ClassifiedSource[]> {
  const sources: ClassifiedSource[] = []
  const inspectedPaths = new Set(classificationPaths(snapshot.files))
  const proof = snapshot.publicationProof
  if (
    (await digest(new TextEncoder().encode(JSON.stringify(proof.files)).buffer)) !==
    proof.artifactSha256
  )
    fail(409, 'SELF_HOSTING_ARTIFACT_MANIFEST_HASH_MISMATCH')
  const prefix = `https://self-hosting-assets.invalid/runtime/${slug}/${snapshot.version}/`,
    policy = internalPreviewPolicy(prefix, [])
  if (
    !policy
      .split(';')
      .map((s) => s.trim())
      .includes('sandbox allow-scripts') ||
    policy.includes('allow-same-origin')
  )
    fail(500, 'SELF_HOSTING_SANDBOX_POLICY_INVALID')
  for (const file of proof.files) {
    const response = await fetchRuntimeAsset(
      env.ASSETS,
      new Request(prefix + file.path.slice(1), { method: 'GET', redirect: 'manual' }),
    )
    if (response.status !== 200) fail(409, 'SELF_HOSTING_DEPLOYED_ASSET_MISSING')
    const bytes = await response.arrayBuffer()
    if (bytes.byteLength !== file.bytes || (await digest(bytes)) !== file.sha256)
      fail(409, 'SELF_HOSTING_DEPLOYED_ASSET_HASH_MISMATCH')
    if (inspectedPaths.has(file.path)) {
      const source = classificationSource(file.path, new TextDecoder().decode(bytes))
      if (source) sources.push(source)
    }
  }
  return sources
}
// A separately authored reconstruction has no original-comparison lease. Only the
// deployed, reviewed snapshot may transition its exact blocked draft via CAS.
async function verifiedRebuild(b: Record<string, unknown>, env: Env) {
  const slug = str(b.reconstructionSlug, /^pen-[a-z0-9]{26}$/, 'SLUG')
  const record = (
    rebuiltData as Record<
      string,
      Snapshot & {
        title: string
        section: string
        label: string
        failureCode: string
        reviewPolicy?: string
        reconstruction: { kind: string; referenceStatus: string }
      }
    >
  )[slug]
  if (
    !record ||
    record.version !== b.version ||
    record.publicationProof.proofSha256 !== b.proofSha256 ||
    record.reconstruction.kind !== 'authored' ||
    record.reconstruction.referenceStatus !== 'not-verified' ||
    automated[slug] ||
    Object.hasOwn(originalData, slug) ||
    Object.hasOwn(reconstructedData, slug)
  )
    fail(409, 'REBUILD_DEPLOYED_PROOF_MISMATCH')
  const row = await env.DB.prepare(join + ' AND e.slug=?')
    .bind(slug)
    .first<Row>()
  if (!row || row.entry_status === 'unpublished') return null
  if (
    await env.DB.prepare("SELECT 1 FROM example_reports WHERE entry_id=? AND status='open' LIMIT 1")
      .bind(row.entry_id)
      .first()
  )
    return null
  const { root, hosting: previous } = metadata(row)
  if (
    row.entry_status === 'published' &&
    previous?.state === 'published' &&
    previous.version === record.version
  )
    return null
  eligible(row)
  const review = root.qualityReview as { policyId?: string; reason?: string } | undefined
  // D090 changed the candidate version exactly once, leaving the failed conversion intact.
  const held =
    record.reviewPolicy === hold.policyId &&
    review?.policyId === hold.policyId &&
    review.reason === 'SOURCE_AND_RUNTIME_VERIFICATION_REQUIRED' &&
    row.candidate_status === 'approved' &&
    previous?.candidateVersion === row.version - 1 &&
    hold.items.some(
      (i) =>
        i.slug === slug && i.canonicalUrl === row.canonical_url && i.previousTitle === row.title,
    )
  // Only the signed dialog correction may replace this specific published proof.
  const repair =
    slug === 'pen-01mb0dz16rwszagxqwtrbnp1y3' &&
    record.version === '980adaefee00ddc57a3b' &&
    row.version === 4 &&
    row.entry_status === 'published' &&
    row.runtime_verified === 1 &&
    row.candidate_status === 'approved' &&
    !review &&
    !record.reviewPolicy &&
    previous?.state === 'published' &&
    previous.kind === 'authored' &&
    previous.version === 'df4f9f40847e80561c3a' &&
    previous.proofSha256 === 'ad766197d2bfb5cdf0b8a1ef5b574dc8cd8ed033d3270db31f0f6f03adfe631c' &&
    (previous.originalConversion as { failureCode?: string } | undefined)?.failureCode ===
      record.failureCode
  if (
    (!repair &&
      (row.entry_status !== 'draft' ||
        (!held && (row.candidate_status !== 'analyzing' || !!review || !!record.reviewPolicy)) ||
        row.runtime_verified !== 0 ||
        previous?.state !== 'blocked' ||
        previous.failureCode !== record.failureCode)) ||
    row.license_code !== 'MIT' ||
    row.canonical_url !== record.canonicalUrl ||
    row.version !== record.publicationProof.sourceCandidateVersion ||
    !previous?.required
  )
    fail(409, 'REBUILD_TARGET_CHANGED')
  sameTarget(row, held ? { ...previous, candidateVersion: row.version } : previous)
  if (held) {
    root.resolvedQualityReview = {
      ...review,
      resolution: 'verified-reconstruction',
      version: record.version,
    }
    delete root.qualityReview
  }
  const { artifactSha256, proofSha256, commit } = record.publicationProof
  const h: Hosting = {
    ...previous,
    version: record.version,
    artifactSha256,
    proofSha256,
    commit,
    sourceCandidateVersion: row.version,
    originalConversion: repair
      ? previous.originalConversion
      : {
          state: previous.state,
          failureCode: previous.failureCode,
          runId: previous.runId,
        },
    failureCode: null,
    failureDetail: null,
    referenceStatus: 'not-verified',
    kind: 'authored',
  }
  const sources = await verifyAssets(deployed(row, h, record), slug, env)
  const classification = classifyCode(sources)
  classification.basis = 'source-bound-reviewed-code'
  classification.suggestedTitle = record.title
  classification.section = record.section
  classification.unresolvedReason = null
  classification.tags = classification.tags.filter((t) => t.axis !== 'section')
  classification.tags.push({
    axis: 'section',
    key: record.section,
    label: record.label,
    evidence: 'D080-reviewed-reconstruction',
  })
  return {
    row,
    root,
    h,
    classification,
    inspectedFiles: sources.map((s) => s.path),
    alreadyDone: false,
  }
}
export async function publishSelfHosting(raw: string, env: Env) {
  const b = body(raw)
  if (b.reconstructionSlug !== undefined) {
    const target = await verifiedRebuild(b, env)
    if (!target) return { items: [], skipped: true }
    return publishVerified([target], env)
  }
  if (
    !Array.isArray(b.candidateIds) ||
    !b.candidateIds.length ||
    b.candidateIds.length > 1 ||
    new Set(b.candidateIds).size !== b.candidateIds.length
  )
    fail(400, 'SELF_HOSTING_INVALID_CANDIDATE_IDS')
  const validated = []
  for (const rawId of b.candidateIds) {
    const id = str(rawId, /^[A-Za-z0-9_-]{1,100}$/, 'CANDIDATE_ID'),
      row = await find(env, id)
    eligible(row)
    const { root, hosting: h } = metadata(row)
    if (
      !h ||
      !['ready', 'published'].includes(h.state) ||
      (h.state === 'ready' && h.readyCandidateVersion !== row.version) ||
      (h.state === 'published' && (row.entry_status !== 'published' || row.runtime_verified !== 1))
    )
      fail(409, 'SELF_HOSTING_READY_REQUIRED')
    sameTarget(row, h)
    const snapshot = deployed(row, h)
    const sources = await verifyAssets(snapshot, row.slug, env)
    validated.push({
      row,
      root,
      h,
      classification: applyReviewedCodeMetadata(classifyCode(sources), {
        slug: row.slug,
        canonicalUrl: row.canonical_url,
        sourceSignature: snapshot.publicationProof.sourceSignature,
      }),
      inspectedFiles: sources.map((s) => s.path),
      alreadyDone: h.state === 'published',
    })
  }
  return publishVerified(validated, env)
}
async function publishVerified(
  validated: NonNullable<Awaited<ReturnType<typeof verifiedRebuild>>>[],
  env: Env,
) {
  const items = []
  for (const { row, root, h, classification, inspectedFiles, alreadyDone } of validated) {
    if (alreadyDone) {
      items.push({
        candidateId: row.candidate_id,
        entryId: row.entry_id,
        slug: row.slug,
        alreadyPublished: true,
        published: false,
        runtimeVerified: true,
        idempotent: true,
        version: h.version,
        artifactSha256: h.artifactSha256,
        proofSha256: h.proofSha256,
        verificationBasis: 'deployed-ci-catalog-and-all-assets-sha256',
        browserVerificationPerformedByThisEndpoint: false,
      })
      continue
    }
    const publicationTitle =
      h.kind === 'authored' || isGenericExampleTitle(row.title)
        ? classification.suggestedTitle
        : row.title
    if (!publicationTitle || isGenericExampleTitle(publicationTitle))
      fail(409, 'SELF_HOSTING_MEANINGFUL_TITLE_REQUIRED')
    const now = new Date().toISOString(),
      publicationToken = crypto.randomUUID(),
      next = {
        ...h,
        state: 'published',
        candidateVersion: row.version + 1,
        publicationToken,
        publishedAt: now,
      },
      title = publicationTitle,
      serialized = JSON.stringify({
        ...root,
        selfHosting: next,
        codeClassification: {
          ...classification,
          version: h.version,
          inspectedFiles,
          maxCharactersPerFile: 131072,
          titleChanged: title !== row.title,
          previousTitle: title !== row.title ? row.title : null,
          checkedAt: now,
        },
      })
    await env.DB.batch([
      invalidateCatalog(env.DB),
      env.DB.prepare(
        `UPDATE animation_entries SET summary=COALESCE(?,summary),original_title=CASE WHEN title<>? THEN COALESCE(original_title,title) ELSE original_title END,search_text=CASE WHEN title<>? THEN search_text||' '||? ELSE search_text END,title=?,status='published',runtime_verified=1,published_at=CASE WHEN status='draft' THEN ? ELSE published_at END,updated_at=? WHERE id=? AND candidate_id=? AND source_id=(SELECT source_id FROM candidates WHERE id=?) AND slug=? AND status IN ('draft','published') AND EXISTS(SELECT 1 FROM candidates c JOIN sources s ON s.id=c.source_id JOIN codepen_refs p ON p.animation_entry_id=animation_entries.id AND p.canonical_url=s.canonical_url AND p.active=1 WHERE c.id=? AND c.status IN ('analyzing','review','approved') AND c.version=? AND c.metadata_json=? AND s.canonical_url=?)`,
      ).bind(
        h.kind === 'authored' ? title + ' 효과를 새 코드로 재구성한 예제입니다.' : null,
        title,
        title,
        title,
        title,
        now,
        now,
        row.entry_id,
        row.candidate_id,
        row.candidate_id,
        row.slug,
        row.candidate_id,
        row.version,
        row.metadata_json,
        row.canonical_url,
      ),
      env.DB.prepare(
        `UPDATE candidates SET status='approved',metadata_json=?,version=version+1,updated_at=? WHERE id=? AND version=? AND metadata_json=? AND status IN ('analyzing','review','approved') AND EXISTS(SELECT 1 FROM animation_entries e WHERE e.id=? AND e.candidate_id=candidates.id AND e.source_id=candidates.source_id AND e.slug=? AND e.status='published' AND e.runtime_verified=1 AND e.updated_at=? AND EXISTS(SELECT 1 FROM sources s JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.canonical_url=s.canonical_url AND p.active=1 WHERE s.id=candidates.source_id AND s.canonical_url=?))`,
      ).bind(
        serialized,
        now,
        row.candidate_id,
        row.version,
        row.metadata_json,
        row.entry_id,
        row.slug,
        now,
        row.canonical_url,
      ),
      ...classificationTagStatements(
        env.DB,
        row.entry_id,
        row.candidate_id,
        serialized,
        classification,
      ),
    ])
    const after = await find(env, row.candidate_id),
      state = metadata(after).hosting
    if (
      after.entry_status !== 'published' ||
      after.runtime_verified !== 1 ||
      state?.publicationToken !== publicationToken
    )
      fail(409, 'SELF_HOSTING_PUBLICATION_CAS_CONFLICT')
    items.push({
      candidateId: row.candidate_id,
      entryId: row.entry_id,
      slug: row.slug,
      alreadyPublished: row.entry_status === 'published',
      published: row.entry_status === 'draft',
      runtimeVerified: true,
      version: h.version,
      artifactSha256: h.artifactSha256,
      proofSha256: h.proofSha256,
      verificationBasis: 'deployed-ci-catalog-and-all-assets-sha256',
      browserVerificationPerformedByThisEndpoint: false,
    })
  }
  return { items }
}
export async function bootstrapSelfHosting(raw: string, env: Env) {
  const b = body(raw)
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 50)
    fail(400, 'SELF_HOSTING_INVALID_BOOTSTRAP_ITEMS')
  const seen = new Set<string>(),
    items = []
  for (const input of b.items) {
    const item = object(input),
      slug = str(item.slug, /^[a-z0-9-]{1,120}$/, 'SLUG'),
      canonical = str(item.canonicalUrl, /^https:\/\/codepen\.io\/.+$/, 'CANONICAL')
    if (seen.has(slug) || parseCodePenUrl(canonical)?.canonicalUrl !== canonical)
      fail(400, 'SELF_HOSTING_INVALID_BOOTSTRAP_IDENTITY')
    seen.add(slug)
    const row = await env.DB.prepare(
      join +
        " AND e.slug=? AND s.canonical_url=? AND e.status='published' AND e.preview_kind='codepen' AND c.status IN ('analyzing','review','approved')",
    )
      .bind(slug, canonical)
      .first<Row>()
    if (!row) {
      items.push({ slug, queued: false, reason: 'NOT_CURRENTLY_PUBLISHED_CODEPEN' })
      continue
    }
    if (existing[slug] || automated[slug]) {
      items.push({ slug, queued: false, reason: 'INTERNAL_SNAPSHOT_ALREADY_EXISTS' })
      continue
    }
    const { root, hosting: h } = metadata(row)
    if (h) {
      items.push({ slug, queued: false, reason: 'SELF_HOSTING_STATE_ALREADY_EXISTS' })
      continue
    }
    const queued = {
        required: true,
        state: 'queued',
        attempts: 0,
        bootstrapAt: new Date().toISOString(),
      },
      success = await cas(env, row, { ...root, selfHosting: queued }, new Date().toISOString())
    items.push({
      slug,
      candidateId: row.candidate_id,
      queued: success,
      reason: success ? 'QUEUED' : 'CAS_CONFLICT',
    })
  }
  return { items }
}
