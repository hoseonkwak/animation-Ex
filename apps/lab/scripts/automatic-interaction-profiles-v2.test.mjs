import test from 'node:test'
import { URL } from 'node:url'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { AUTOMATIC_INTERACTION_PROFILES } from './automatic-interaction-profiles.mjs'
import {
  AUTOMATIC_INTERACTION_PROFILES_V2,
  AUTOMATIC_INTERACTION_POLICY_V2,
  assertAutomaticStaticObservationV2,
  assertAutomaticInteractionObservationsV2,
} from './automatic-interaction-profiles-v2.mjs'
import {
  automaticProfilePolicyDescriptors,
  resolveAutomaticProfileForValidation,
  resolveAutomaticProfileForProof,
} from './automatic-interaction-profile-registry.mjs'
const current = AUTOMATIC_INTERACTION_PROFILES_V2.find((p) => p.id === 'static-roboto-mail'),
  legacy = AUTOMATIC_INTERACTION_PROFILES.find((p) => p.id === 'number-sum')
const proof = (a, h, policyId) => ({
  id: a.id,
  slug: a.slug,
  canonicalUrl: a.canonicalUrl,
  sourceSignature: a.sourceSignature,
  moduleSha256: h,
  ...(policyId ? { policyId } : {}),
})
test('policy selector preserves frozen v1 bytes and selects versions by exact source', () => {
  assert.equal(
    createHash('sha256')
      .update(readFileSync(new URL('./automatic-interaction-profiles.mjs', import.meta.url)))
      .digest('hex'),
    '561a2e56792a6fd8b17f57a35a1c6e87c9ef888f4a3a77872e61c9f8b6fc1490',
  )
  assert.equal(resolveAutomaticProfileForValidation(legacy).policyId, 'D087-native-static-v1')
  assert.equal(
    resolveAutomaticProfileForValidation(current).policyId,
    AUTOMATIC_INTERACTION_POLICY_V2,
  )
  assert.equal(
    resolveAutomaticProfileForValidation({ ...current, sourceSignature: '0'.repeat(64) }).status,
    'held',
  )
  assert.equal(
    resolveAutomaticProfileForValidation(current, { policyId: 'future-unknown' }).code,
    'PROFILE_POLICY_UNKNOWN',
  )
})
test('historical v1 proof has legacy shape; v2 requires explicit matching policy and hash', () => {
  const [one, two] = automaticProfilePolicyDescriptors()
  assert.equal(
    resolveAutomaticProfileForProof(legacy, proof(legacy, one.moduleSha256)).status,
    'available',
  )
  assert.equal(
    resolveAutomaticProfileForProof(current, proof(current, two.moduleSha256, two.policyId)).status,
    'available',
  )
  assert.equal(
    resolveAutomaticProfileForProof(current, proof(current, two.moduleSha256)).code,
    'PROFILE_PROOF_POLICY_MISMATCH',
  )
  assert.equal(
    resolveAutomaticProfileForProof(current, proof(current, one.moduleSha256, one.policyId)).status,
    'held',
  )
  assert.equal(
    resolveAutomaticProfileForProof(current, proof(current, '0'.repeat(64), two.policyId)).code,
    'PROFILE_PROOF_MODULE_UNKNOWN',
  )
  assert.equal(
    resolveAutomaticProfileForProof(current, {
      ...proof(current, two.moduleSha256, two.policyId),
      canonicalUrl: 'https://other.invalid',
    }).code,
    'PROFILE_PROOF_SOURCE_UNBOUND',
  )
})
const row = () => ({
  slug: current.slug,
  policyId: AUTOMATIC_INTERACTION_POLICY_V2,
  displayKind: 'static',
  fontRole: 'source-defined-serif-heading-and-system-roboto-fallback',
  viewport: { width: 390, height: 844, clientWidth: 390 },
  geometry: { documentWidth: 390, bodyWidth: 390 },
  mail: {
    role: 'article',
    label: 'New in Halyard: quiet drafts',
    emailRole: 'email',
    rect: { x: 0, width: 390, right: 390 },
  },
  heading: {
    text: 'Memaid Diagrams, now on CodePen',
    fontFamily: 'Charter, Georgia, Cambria, "Times New Roman", serif',
    fontSize: '24px',
    fontWeight: '700',
    rect: { x: 40, right: 350, width: 310, height: 63 },
    display: 'block',
    visibility: 'visible',
    opacity: '1',
  },
  cta: {
    text: 'Explore Mermaid Examples',
    href: 'https://codepen.io/collection/xepBVz',
    target: '_blank',
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    fontSize: '16px',
    fontWeight: '600',
    backgroundColor: 'rgb(29, 78, 216)',
    rect: { x: 40, right: 300, width: 260, height: 48 },
    display: 'inline-block',
    visibility: 'visible',
    opacity: '1',
  },
  visibleText:
    'CodePen now supports Mermaid as a Block. A .mmd or .mermaid file. Within Markdown .md files — Team CodePen',
  fonts: [{ family: 'Roboto', weight: '300', status: 'unloaded' }],
})
test('font fallback remains authored: unused declared Roboto is not misrepresented as selected', () => {
  assert.equal(assertAutomaticStaticObservationV2(current, row()), true)
  const loaded = row()
  loaded.fonts[0].status = 'loaded'
  assert.equal(assertAutomaticStaticObservationV2(current, loaded), true)
  for (const mutate of [
    (r) => (r.fonts = []),
    (r) => (r.fonts[0].status = 'error'),
    (r) => (r.heading.text = 'Wrong heading'),
    (r) => (r.cta.fontFamily = 'Roboto'),
    (r) => (r.cta.rect.right = 1000),
    (r) => (r.visibleText = ''),
    (r) => (r.mail.rect.width = 600),
    (r) => (r.geometry.documentWidth = 900),
  ]) {
    const r = row()
    mutate(r)
    assert.throws(() => assertAutomaticStaticObservationV2(current, r))
  }
})

test('timeline semantics require all years, SVG geometry and three actually loaded font roles', () => {
  const artifact = AUTOMATIC_INTERACTION_PROFILES_V2.find((p) => p.id === 'static-mermaid-timeline')
  const visible = {
    rect: { width: 300, height: 50 },
    display: 'block',
    visibility: 'visible',
    opacity: '1',
  }
  const r = {
    slug: artifact.slug,
    policyId: AUTOMATIC_INTERACTION_POLICY_V2,
    displayKind: 'static',
    fontRole: 'three-declared-text-fonts-and-native-svg-system-fallback',
    viewport: { width: 390, height: 844 },
    geometry: { documentWidth: 390, bodyWidth: 390 },
    heading: {
      ...visible,
      text: 'Timeline: A Brief History of CSS',
      fontFamily: '"Bricolage Grotesque", system-ui, sans-serif',
      fontWeight: '800',
      fontSize: '32px',
    },
    paragraph: {
      ...visible,
      fontFamily: '"Public Sans", system-ui, sans-serif',
      text: "The timeline is one of Mermaid's editorial diagrams",
    },
    code: { ...visible, text: ':', fontFamily: '"JetBrains Mono", ui-monospace, monospace' },
    diagram: {
      ...visible,
      id: 'mermaid-fence-0',
      role: 'graphics-document document',
      semanticRole: 'timeline',
      viewBox: { width: 1990, height: 689.43 },
      textNodes: [
        '1994',
        '1996',
        '1998',
        '2005',
        '2009',
        '2015',
        '2017',
        '2023',
        'Håkon Wium Lie proposes CSS',
        'CSS1 becomes a W3C Recommendation',
        'Flexbox goes mainstream',
        'Grid ships in every major browser',
        'Container queries land',
        'The 90s',
        'The Long Wait',
        'The Renaissance',
        'CSS2 arrives',
        'Custom properties everywhere',
        'Web fonts get real',
        'A Brief History of CSS',
      ],
    },
    fonts: ['Bricolage Grotesque', 'Public Sans', 'JetBrains Mono'].map((family) => ({
      family,
      status: 'loaded',
    })),
  }
  assert.equal(assertAutomaticStaticObservationV2(artifact, r), true)
  for (const mutate of [
    (r) => (r.diagram.textNodes = r.diagram.textNodes.filter((x) => x !== '2017')),
    (r) => (r.fonts[2].status = 'unloaded'),
    (r) => (r.diagram.rect.height = 0),
    (r) => (r.code.fontFamily = 'monospace'),
    (r) => (r.policyId = 'D087-native-static-v1'),
  ]) {
    const bad = JSON.parse(JSON.stringify(r))
    mutate(bad)
    assert.throws(() => assertAutomaticStaticObservationV2(artifact, bad))
  }
})

test('pinch profile requires real CSS matrix/geometry, reversible native drag and enforced min bound', () => {
  const p = AUTOMATIC_INTERACTION_PROFILES_V2.find((p) => p.id === 'pinch-zoom-native-bounds')
  const state = (scale = 1, x = 0, y = 0, minScale = 0.01, minAttribute = null) => ({
    registered: true,
    text: "I'm a pinchable header!",
    scale,
    x,
    y,
    minScale,
    minAttribute,
    matrix: { a: scale, d: scale, e: x, f: y },
    target: { x: 8 + x, y: 29 + y, width: 300 * scale, height: 38 * scale },
    stage: { width: 300, height: 80 },
    viewportScale: 1,
    dpr: 1,
    scrollY: 0,
    overflow: 'hidden',
  })
  const row = {
    slug: p.slug,
    policyId: AUTOMATIC_INTERACTION_POLICY_V2,
    displayKind: 'interactive',
    states: {
      initial: state(),
      zoomed: state(1.5, -50, -10),
      dragged: state(1.5, -14, -4),
      returned: state(1.5, -50, -10),
      zoomedOut: state(),
      minRaised: state(1.25, 0, 0, 1.25, '1.25'),
      minBlocked: state(1.25, 0, 0, 1.25, '1.25'),
      restored: state(1, 0, 0, 0.01, '0.01'),
    },
    actions: [
      'wheel:-150',
      'pointer-drag:36,6',
      'pointer-drag:-36,-6',
      'wheel:100',
      'component.minScale=1.25',
      'wheel:150',
      'component.minScale=0.01;component.setTransform({scale:1,x:0,y:0})',
    ],
  }
  assert.equal(assertAutomaticInteractionObservationsV2(p.id, [row]), true)
  for (const mutate of [
    (r) => (r.states.zoomed.viewportScale = 1.5),
    (r) => (r.states.dragged.matrix.e = 0),
    (r) => (r.states.dragged.target.x = r.states.zoomed.target.x),
    (r) => (r.states.minRaised.scale = 1),
    (r) => (r.states.minBlocked = state(0.625, 0, 0, 1.25, '1.25')),
    (r) => (r.states.restored.target.width = 450),
  ]) {
    const bad = JSON.parse(JSON.stringify(row))
    mutate(bad)
    assert.throws(() => assertAutomaticInteractionObservationsV2(p.id, [bad]))
  }
})
