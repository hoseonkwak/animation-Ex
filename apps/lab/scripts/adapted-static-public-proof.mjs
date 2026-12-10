import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import {
  assertAdaptedStaticProof,
  auditAdaptedStaticArtifact,
  resolveAdaptedStaticProfile,
  assertAdaptedStaticRoundtrip,
  ADAPTED_STATIC_VALIDATOR,
} from './adapted-static-validation.mjs'
import { assertAutomaticStaticObservation } from './automatic-interaction-profiles.mjs'
import { assertAutomaticStaticObservationV2 } from './automatic-interaction-profiles-v2.mjs'
export const ADAPTED_STATIC_PUBLIC_PROOF_POLICY = 'adapted-static-public-proof-metadata-v1'
export const ADAPTED_STATIC_FROZEN_VALIDATOR_SHA256 =
  'ac137f609355909f05887188486520af7c220be38fef7bb75cb78189d3f9dabf'
const SEMANTIC_MODULES = Object.freeze([
  Object.freeze({
    name: 'automatic-interaction-profiles.mjs',
    sha256: '561a2e56792a6fd8b17f57a35a1c6e87c9ef888f4a3a77872e61c9f8b6fc1490',
  }),
  Object.freeze({
    name: 'automatic-interaction-profiles-v2.mjs',
    sha256: 'f25af7b09dd262d5f8efd77d9d045574faf769f14a670f75174e7b313851303a',
  }),
])
const hash = (b) => createHash('sha256').update(b).digest('hex'),
  validHash = (h) => typeof h === 'string' && /^[a-f0-9]{64}$/.test(h)
const must = (ok, code) => {
  if (!ok) throw Object.assign(new Error(code), { code })
}
const exactKeys = (obj, keys) =>
  must(
    obj && JSON.stringify(Object.keys(obj).sort()) === JSON.stringify([...keys].sort()),
    'STATIC_PUBLIC_SCHEMA_INVALID',
  )
function projectionFromPreparedBytes(bytes) {
  must(
    Buffer.isBuffer(bytes) && bytes.length < 3 * 1024 * 1024,
    'STATIC_PUBLIC_PREPARED_BYTES_INVALID',
  )
  const proof = JSON.parse(bytes)
  must(!Object.hasOwn(proof, 'publicProjection'), 'STATIC_PUBLIC_ALREADY_PROJECTED')
  for (const row of proof.rows ?? [])
    for (const c of row.captures ?? []) {
      const expected =
        row.viewport.width + 'x' + row.viewport.height + '-' + row.restart + '-' + c.name + '.png'
      must(
        typeof c.path === 'string' && path.basename(c.path.replaceAll('\\', '/')) === expected,
        'STATIC_PUBLIC_CAPTURE_NAME_INVALID',
      )
      c.path = expected
    }
  proof.publicProjection = {
    policy: ADAPTED_STATIC_PUBLIC_PROOF_POLICY,
    preparedProofSha256: hash(bytes),
    captureStorage: 'private-stage',
    pngBytesRecheckedByCI: false,
  }
  return proof
}
export async function prepareAdaptedStaticPublicProof(artifact, { proofPath, captureRoot }) {
  const original = await readFile(proofPath),
    prepared = JSON.parse(original)
  must(typeof captureRoot === 'string', 'STATIC_PUBLIC_CAPTURE_ROOT_REQUIRED')
  await assertAdaptedStaticProof(artifact, prepared, { captureRoot })
  const proof = projectionFromPreparedBytes(original)
  await auditAdaptedStaticPublicProof(artifact, proof)
  const bytes = Buffer.from(JSON.stringify(proof, null, 2) + '\n')
  return { proof, bytes, sha256: hash(bytes), preparedProofSha256: hash(original) }
}
export async function auditAdaptedStaticPublicProof(artifact, proof, { preparedProofSha256 } = {}) {
  const schema = [
    'schemaVersion',
    'validator',
    'decision',
    'slug',
    'version',
    'sourceSignature',
    'artifactSha256',
    'canonicalUrl',
    'displayKind',
    'kind',
    'originalComparison',
    'complete',
    'rows',
    'validatorSourceSha256',
    'semanticModules',
    'metadataSha256',
    'planSha256',
    'profile',
    'publicProjection',
  ]
  exactKeys(proof, schema)
  must(
    proof.schemaVersion === 1 &&
      proof.validator === ADAPTED_STATIC_VALIDATOR &&
      proof.decision === 'D-088' &&
      proof.kind === 'adapted-original' &&
      proof.displayKind === 'static' &&
      proof.originalComparison === 'not-verified' &&
      proof.complete === true,
    'STATIC_PUBLIC_CLAIM_INVALID',
  )
  for (const key of ['slug', 'version', 'sourceSignature', 'artifactSha256', 'canonicalUrl'])
    must(proof[key] === artifact[key], 'STATIC_PUBLIC_ARTIFACT_UNBOUND')
  const policy = proof.publicProjection
  exactKeys(policy, ['policy', 'preparedProofSha256', 'captureStorage', 'pngBytesRecheckedByCI'])
  must(
    policy.policy === ADAPTED_STATIC_PUBLIC_PROOF_POLICY &&
      validHash(policy.preparedProofSha256) &&
      policy.captureStorage === 'private-stage' &&
      policy.pngBytesRecheckedByCI === false,
    'STATIC_PUBLIC_PROJECTION_INVALID',
  )
  must(
    !preparedProofSha256 || preparedProofSha256 === policy.preparedProofSha256,
    'STATIC_PUBLIC_PREPARED_HASH_CHANGED',
  )
  must(
    proof.validatorSourceSha256 === ADAPTED_STATIC_FROZEN_VALIDATOR_SHA256 &&
      hash(await readFile(new URL('./adapted-static-validation.mjs', import.meta.url))) ===
        ADAPTED_STATIC_FROZEN_VALIDATOR_SHA256,
    'STATIC_PUBLIC_VALIDATOR_CHANGED',
  )
  must(
    JSON.stringify(proof.semanticModules) === JSON.stringify(SEMANTIC_MODULES),
    'STATIC_PUBLIC_SEMANTIC_POLICY_CHANGED',
  )
  for (const m of SEMANTIC_MODULES)
    must(
      hash(await readFile(new URL(m.name, import.meta.url))) === m.sha256,
      'STATIC_PUBLIC_SEMANTIC_POLICY_CHANGED',
    )
  const audited = await auditAdaptedStaticArtifact(artifact),
    profile = resolveAdaptedStaticProfile(artifact)
  must(
    proof.metadataSha256 === audited.metadataSha256 && proof.planSha256 === audited.planSha256,
    'STATIC_PUBLIC_METADATA_UNBOUND',
  )
  exactKeys(proof.profile, ['id', 'sourceSignature', 'canonicalUrl'])
  must(
    profile?.id === proof.profile.id &&
      proof.profile.sourceSignature === artifact.sourceSignature &&
      proof.profile.canonicalUrl === artifact.canonicalUrl,
    'STATIC_PUBLIC_PROFILE_UNBOUND',
  )
  must(proof.rows?.length === 4, 'STATIC_PUBLIC_FOUR_ROWS_REQUIRED')
  const remaining = new Set(['1280x800:1', '1280x800:2', '390x844:1', '390x844:2']),
    prefix = '/runtime/' + artifact.slug + '/' + artifact.version + '/'
  let captures = 0
  for (const row of proof.rows) {
    exactKeys(row, [
      'viewport',
      'restart',
      'sandbox',
      'displayKind',
      'originalComparison',
      'states',
      'captures',
      'roundtripPixelDifference',
      'staticRenderVerified',
      'responsiveRoundtripVerified',
      'errors',
      'blockedRequests',
      'requested',
    ])
    must(
      remaining.delete(row.viewport?.width + 'x' + row.viewport?.height + ':' + row.restart) &&
        row.sandbox === 'allow-scripts' &&
        row.displayKind === 'static' &&
        row.originalComparison === 'not-verified' &&
        row.staticRenderVerified === true &&
        row.responsiveRoundtripVerified === true &&
        row.errors?.length === 0 &&
        row.blockedRequests?.length === 0,
      'STATIC_PUBLIC_ROW_INVALID',
    )
    must(
      Array.isArray(row.requested) &&
        row.requested.length > 0 &&
        row.requested.every(
          (s) => typeof s === 'string' && (s === '/__adapted_static__' || s.startsWith(prefix)),
        ) &&
        row.requested.includes(prefix),
      'STATIC_PUBLIC_NETWORK_EVIDENCE_INVALID',
    )
    assertAdaptedStaticRoundtrip(row.states)
    must(
      Number.isFinite(row.roundtripPixelDifference) &&
        row.roundtripPixelDifference >= 0 &&
        row.roundtripPixelDifference <= 0.005,
      'STATIC_PUBLIC_ROUNDTRIP_FAILED',
    )
    must(row.captures?.length === 3, 'STATIC_PUBLIC_CAPTURES_MISSING')
    for (let i = 0; i < 3; i++) {
      const state = row.states[i],
        capture = row.captures[i],
        expected =
          i === 1
            ? row.viewport.width === 1280
              ? { width: 390, height: 844 }
              : { width: 1280, height: 800 }
            : row.viewport
      must(
        state.layout.viewport.width === expected.width &&
          state.layout.viewport.height === expected.height &&
          state.semantic.viewport.width === expected.width &&
          state.semantic.viewport.height === expected.height,
        'STATIC_PUBLIC_VIEWPORT_UNBOUND',
      )
      must(
        state.layout.runningAnimations === 0 &&
          state.layout.documentWidth <= expected.width + 1 &&
          state.layout.bodyWidth <= expected.width + 1 &&
          state.layout.visibleText.length > 20 &&
          state.layout.elements.every(
            (e) => e.rect.width > 0 && e.rect.height > 0 && e.display !== 'none',
          ),
        'STATIC_PUBLIC_STATIC_RENDER_FAILED',
      )
      if (profile.id === 'adapted-sora-monthly-report')
        assertAutomaticStaticObservation(artifact, state.semantic)
      else assertAutomaticStaticObservationV2(artifact, state.semantic)
      exactKeys(capture, ['foregroundPixels', 'name', 'path', 'sha256', 'bytes', 'width', 'height'])
      const name = ['baseline', 'reflow', 'returned'][i],
        expectedName =
          row.viewport.width + 'x' + row.viewport.height + '-' + row.restart + '-' + name + '.png'
      must(
        capture.name === name &&
          capture.path === expectedName &&
          capture.width === expected.width &&
          capture.height === expected.height &&
          validHash(capture.sha256) &&
          Number.isSafeInteger(capture.bytes) &&
          capture.bytes >= 100 &&
          capture.bytes <= 8 * 1024 * 1024 &&
          Number.isSafeInteger(capture.foregroundPixels) &&
          capture.foregroundPixels >= 32 &&
          capture.foregroundPixels <= capture.width * capture.height,
        'STATIC_PUBLIC_CAPTURE_METADATA_INVALID',
      )
      captures++
    }
    if (row.roundtripPixelDifference === 0)
      must(
        row.captures[0].sha256 === row.captures[2].sha256,
        'STATIC_PUBLIC_ROUNDTRIP_CAPTURE_CONFLICT',
      )
  }
  must(captures === 12 && remaining.size === 0, 'STATIC_PUBLIC_CAPTURE_COUNT_INVALID')
  return {
    status: 'audited',
    validator: ADAPTED_STATIC_PUBLIC_PROOF_POLICY,
    slug: artifact.slug,
    version: artifact.version,
    artifactSha256: artifact.artifactSha256,
    preparedProofSha256: policy.preparedProofSha256,
    publishedFileBytesVerified: true,
    captureMetadataVerified: true,
    privateCaptureBytesVerified: false,
    rows: 4,
    captures,
  }
}
