import * as v1 from './automatic-interaction-profiles.mjs'
import * as v2 from './automatic-interaction-profiles-v2.mjs'
import * as v3 from './automatic-interaction-profiles-v3.mjs'
import * as v4 from './automatic-interaction-profiles-v4.mjs'

// Frozen per-policy modules are selected independently; historical evidence never follows latest.
export const AUTOMATIC_PROFILE_REGISTRY_PROTOCOL = 2
const handlers = Object.freeze([
  // Keep historical handlers in their original order.
  Object.freeze({
    policyId: 'D087-native-static-v1',
    schemaVersion: 1,
    modulePath: 'scripts/automatic-interaction-profiles.mjs',
    moduleSha256: '561a2e56792a6fd8b17f57a35a1c6e87c9ef888f4a3a77872e61c9f8b6fc1490',
    currentSha: v1.automaticInteractionProfileModuleSha256,
    resolve: v1.resolveAutomaticInteractionProfile,
    run: v1.runAutomaticInteractionProfile,
    inspectStatic: v1.inspectAutomaticStaticSemantics,
    assertObservations: v1.assertAutomaticInteractionObservations,
    assertStatic: v1.assertAutomaticStaticObservation,
    checkpointNames: v1.automaticInteractionCheckpointNames,
  }),
  Object.freeze({
    policyId: v2.AUTOMATIC_INTERACTION_POLICY_V2,
    schemaVersion: 2,
    modulePath: 'scripts/automatic-interaction-profiles-v2.mjs',
    moduleSha256: 'f25af7b09dd262d5f8efd77d9d045574faf769f14a670f75174e7b313851303a',
    currentSha: v2.automaticInteractionProfileModuleSha256V2,
    resolve: v2.resolveAutomaticInteractionProfileV2,
    run: v2.runAutomaticInteractionProfileV2,
    inspectStatic: v2.inspectAutomaticStaticSemanticsV2,
    assertObservations: v2.assertAutomaticInteractionObservationsV2,
    assertStatic: v2.assertAutomaticStaticObservationV2,
    checkpointNames: v2.automaticInteractionCheckpointNamesV2,
  }),
  Object.freeze({
    ...v3,
    schemaVersion: 3,
    modulePath: 'scripts/automatic-interaction-profiles-v3.mjs',
    moduleSha256: '9a758a0829e267ac90e065b470681b70e4d2ed7435da1bfb5de8d3371c585b10',
  }),
  Object.freeze({
    ...v4,
    schemaVersion: 4,
    modulePath: 'scripts/automatic-interaction-profiles-v4.mjs',
    moduleSha256: 'f82e4bfde83622048080d04e4dfe325c8e55b2c20b031553d601915d3da38e4b',
  }),
])
export function automaticProfilePolicyDescriptors() {
  return handlers.map(({ policyId, schemaVersion, modulePath, moduleSha256 }) => ({
    policyId,
    schemaVersion,
    modulePath,
    moduleSha256,
  }))
}
function selected(handler, artifact) {
  if (handler.currentSha() !== handler.moduleSha256)
    return { status: 'held', code: 'PROFILE_POLICY_MODULE_CHANGED' }
  const result = handler.resolve(artifact)
  if (result?.status !== 'available') return result
  return {
    ...result,
    policyId: handler.policyId,
    schemaVersion: handler.schemaVersion,
    moduleSha256: handler.moduleSha256,
    handler,
  }
}
/** Fresh validation: choose only a uniquely source-bound policy. Never prefer latest. */
export function resolveAutomaticProfileForValidation(artifact, { policyId } = {}) {
  const eligible = policyId ? handlers.filter((h) => h.policyId === policyId) : handlers
  if (!eligible.length) return { status: 'held', code: 'PROFILE_POLICY_UNKNOWN' }
  const results = eligible.map((h) => selected(h, artifact)).filter(Boolean),
    available = results.filter((r) => r.status === 'available')
  if (available.length > 1) return { status: 'held', code: 'PROFILE_POLICY_AMBIGUOUS' }
  return available[0] ?? results[0] ?? null
}
/** Existing evidence is dispatched by its recorded hash, not the current active policy.
 * Legacy v1 has no policyId; only its exact frozen module SHA provides that compatibility.
 */
export function resolveAutomaticProfileForProof(artifact, recorded) {
  if (!recorded || !/^[a-f0-9]{64}$/.test(recorded.moduleSha256 ?? ''))
    return { status: 'held', code: 'PROFILE_PROOF_MODULE_REQUIRED' }
  const match = handlers.filter((h) => h.moduleSha256 === recorded.moduleSha256)
  if (match.length !== 1) return { status: 'held', code: 'PROFILE_PROOF_MODULE_UNKNOWN' }
  const handler = match[0]
  if (
    (handler.schemaVersion >= 2 && recorded.policyId !== handler.policyId) ||
    (recorded.policyId !== undefined && recorded.policyId !== handler.policyId)
  )
    return { status: 'held', code: 'PROFILE_PROOF_POLICY_MISMATCH' }
  const result = selected(handler, artifact)
  if (result?.status !== 'available')
    return result ?? { status: 'held', code: 'PROFILE_PROOF_SOURCE_UNBOUND' }
  if (
    recorded.id !== result.profile.id ||
    recorded.slug !== artifact.slug ||
    recorded.canonicalUrl !== artifact.canonicalUrl ||
    recorded.sourceSignature !== artifact.sourceSignature
  )
    return { status: 'held', code: 'PROFILE_PROOF_SOURCE_UNBOUND' }
  return result
}

export function automaticProfileProofBinding(resolution) {
  const { profile: p } = resolution
  return {
    id: p.id,
    slug: p.slug,
    canonicalUrl: p.canonicalUrl,
    sourceSignature: p.sourceSignature,
    moduleSha256: resolution.moduleSha256,
    ...(resolution.schemaVersion >= 2 ? { policyId: resolution.policyId } : {}),
  }
}
